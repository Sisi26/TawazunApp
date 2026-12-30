import Capacitor
import CoreMotion
import UIKit

@objc(StepsPlugin)
public class StepsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StepsPlugin"
    public let jsName = "TawazunSteps"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSteps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise)
    ]

    private let pedometer = CMPedometer()

    private func status() -> [String: Any] {
        let permission: String
        switch CMPedometer.authorizationStatus() {
        case .authorized: permission = "granted"
        case .denied, .restricted: permission = "denied"
        default: permission = "prompt"
        }
        return ["available": CMPedometer.isStepCountingAvailable(), "permission": permission]
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        call.resolve(status())
    }

    // iOS shows the Motion prompt on the first query.
    @objc func requestPermission(_ call: CAPPluginCall) {
        guard CMPedometer.isStepCountingAvailable() else { return call.resolve(status()) }
        let now = Date()
        pedometer.queryPedometerData(from: now.addingTimeInterval(-60), to: now) { [weak self] _, _ in
            guard let self = self else { return }
            call.resolve(self.status())
        }
    }

    // start / end: milliseconds since 1970. CoreMotion keeps about 7 days of history.
    @objc func getSteps(_ call: CAPPluginCall) {
        guard let start = call.getDouble("start"), let end = call.getDouble("end"), end > start else {
            return call.reject("start and end are required")
        }
        pedometer.queryPedometerData(from: Date(timeIntervalSince1970: start / 1000),
                                     to: Date(timeIntervalSince1970: end / 1000)) { data, error in
            if let error = error { return call.reject(error.localizedDescription) }
            call.resolve(["steps": data?.numberOfSteps.intValue ?? 0])
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let url = URL(string: UIApplication.openSettingsURLString) {
                UIApplication.shared.open(url)
            }
            call.resolve()
        }
    }
}
