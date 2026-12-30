# Email templates (Authentication > Emails > Templates)
Paste into BOTH "Confirm signup" (first sign-in of a new address) and "Magic link" (returning users).
They must contain {{ .Token }} and no {{ .ConfirmationURL }}.

Subject: رمز الدخول إلى توازن | Your Tawazun code

<div dir="rtl" style="font-family:sans-serif">
  <p>رمز الدخول إلى توازن:</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:6px" dir="ltr">{{ .Token }}</p>
  <p dir="ltr">Your Tawazun sign-in code. It expires soon; ignore this email if you did not request it.</p>
</div>
