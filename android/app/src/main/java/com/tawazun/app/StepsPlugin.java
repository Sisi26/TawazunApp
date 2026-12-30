package com.tawazun.app;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.fitness.FitnessLocal;
import com.google.android.gms.fitness.LocalRecordingClient;
import com.google.android.gms.fitness.data.LocalBucket;
import com.google.android.gms.fitness.data.LocalDataPoint;
import com.google.android.gms.fitness.data.LocalDataSet;
import com.google.android.gms.fitness.data.LocalDataType;
import com.google.android.gms.fitness.data.LocalField;
import com.google.android.gms.fitness.request.LocalDataReadRequest;
import java.util.concurrent.TimeUnit;

/** Phone step counting with the Recording API: counts in the background, stored on device (10 days). */
@CapacitorPlugin(
    name = "TawazunSteps",
    permissions = { @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }) }
)
public class StepsPlugin extends Plugin {

    private boolean available() {
        return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(
            getContext(), LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE) == ConnectionResult.SUCCESS;
    }

    private boolean granted() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || getPermissionState("activity") == PermissionState.GRANTED;
    }

    private JSObject status() {
        String permission = "granted";
        if (!granted()) permission = getPermissionState("activity") == PermissionState.DENIED ? "denied" : "prompt";
        return new JSObject().put("available", available()).put("permission", permission);
    }

    /** Recording starts from the first subscribe; repeating it is harmless. */
    private void subscribe(Runnable then, PluginCall call) {
        FitnessLocal.getLocalRecordingClient(getContext())
            .subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA)
            .addOnSuccessListener(unused -> then.run())
            .addOnFailureListener(e -> call.reject("subscribe failed: " + e.getMessage()));
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (granted()) {
            finishPermission(call);
        } else {
            requestPermissionForAlias("activity", call, "permissionResult");
        }
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        finishPermission(call);
    }

    private void finishPermission(PluginCall call) {
        if (granted() && available()) {
            subscribe(() -> call.resolve(status()), call);
        } else {
            call.resolve(status());
        }
    }

    @PluginMethod
    public void getSteps(PluginCall call) {
        Double start = call.getDouble("start");
        Double end = call.getDouble("end");
        if (start == null || end == null || end <= start) {
            call.reject("start and end are required");
            return;
        }
        if (!granted() || !available()) {
            call.reject("step counting is not available");
            return;
        }
        subscribe(() -> read(start.longValue(), end.longValue(), call), call);
    }

    private void read(long startMs, long endMs, PluginCall call) {
        LocalDataReadRequest request = new LocalDataReadRequest.Builder()
            .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
            .bucketByTime(1, TimeUnit.DAYS)
            .setTimeRange(startMs / 1000, endMs / 1000, TimeUnit.SECONDS)
            .build();
        FitnessLocal.getLocalRecordingClient(getContext())
            .readData(request)
            .addOnSuccessListener(response -> {
                long total = 0;
                for (LocalBucket bucket : response.getBuckets()) {
                    for (LocalDataSet set : bucket.getDataSets()) {
                        for (LocalDataPoint point : set.getDataPoints()) {
                            total += point.getValue(LocalField.FIELD_STEPS).asInt();
                        }
                    }
                }
                call.resolve(new JSObject().put("steps", total));
            })
            .addOnFailureListener(e -> call.reject("read failed: " + e.getMessage()));
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", getContext().getPackageName(), null));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }
}
