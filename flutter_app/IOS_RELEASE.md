# iPhone (App Store) release checklist

Status on 5 Dec 2026: the iOS Runner project exists (bundle ID
`com.imaanakhlaq`, iOS 15+, iPhone and iPad). It has never been built,
signed or uploaded. Windows cannot build iOS; a Mac with Xcode or a cloud
Mac build service (Codemagic, GitHub Actions macOS runner) is required.

## A. Code changes Apple review will require

1. **Delete my account inside the app** (App Review 5.1.1(v)). DONE in
   code: `deleteMyAccount` callable (`functions/account-deletion.js`) and a
   "Delete account" item in the Individual side menu and on the family
   home, confirmed by typing DELETE. Individuals lose all their data; a
   parent login is removed and the children stay with their school.
   School-managed logins are told to ask their school.
   **Still to do:** deploy it
   (`firebase deploy --only functions:deleteMyAccount`). Google Play also
   asks for a web page where people can request deletion; add that link in
   Play Console → App content → Data safety.
2. **Sign in with Apple** (App Review 4.8). DONE in code: "Continue with
   Apple" on the iPhone sign-in and signup screens (Firebase Auth's
   `AppleAuthProvider`, no extra package), and the capability in
   `ios/Runner/Runner.entitlements`.
   Apple is enabled in Firebase Authentication, and the App ID
   `com.imaanakhlaq` is registered with Sign in with Apple (5 Dec 2026).
3. **No purchases on iOS yet.** Billing only runs on Android
   (`entitlement.dart`) and courses are free (`coursesFree = true`), so the
   first iOS release has no paywall. If subscriptions are switched on later,
   iOS must use App Store in-app purchase (StoreKit) with its own products
   and server verification. Do not show a Google Play price or a link to an
   outside payment page on iPhone.

## B. Accounts and console setup (owner does these)

1. Apple Developer Program: DONE. Team IMAAN AND AKHLAQ TALKS (PRIVATE)
   LIMITED (`DQRJ5897QW`); select this team for Runner signing in Xcode.
2. App Store Connect: DONE (5 Dec 2026). App "Imaan Akhlaq Learning Hub",
   bundle `com.imaanakhlaq`, SKU `imaanakhlaq-ios`, primary language
   English (U.K.), Apple ID 6843332442. Still to do there: EU trader status
   (Business section), and the store listing below.
3. Firebase: DONE (5 Dec 2026). iOS app `com.imaanakhlaq` is registered
   (App ID `1:373650938167:ios:a8d6952d337d54990d22b2`), Google and Apple
   sign-in are enabled, and the plist includes the iOS OAuth `CLIENT_ID`.
   On the Mac, get the plist with
   `firebase apps:sdkconfig IOS 1:373650938167:ios:a8d6952d337d54990d22b2 -o ios/Runner/GoogleService-Info.plist`
   and run `tool/configure-ios.py` on it. Keep it out of git (already in
   `ios/.gitignore`).

## C. Build on the Mac

```sh
cd flutter_app
python3 tool/configure-ios.py /path/to/GoogleService-Info.plist
flutter pub get
cd ios && pod install && cd ..
open ios/Runner.xcworkspace   # Runner target → Signing & Capabilities → choose Team
flutter build ipa --release \
  --dart-define-from-file=config/firebase.ios.local.json \
  --dart-define=LEARNING_JOURNEY_RELEASE=true \
  --build-name=2.0.1 --build-number=65
```

Upload `build/ios/ipa/*.ipa` with Transporter or Xcode Organizer, then send
it to TestFlight before review.

## D. Store listing

- Screenshots: 6.9" iPhone (1320×2868) is required; 13" iPad (2064×2752) is
  required while the app supports iPad. Set `TARGETED_DEVICE_FAMILY = 1`
  (iPhone only) in Xcode if iPad is not ready.
- Privacy policy URL: https://www.imaanakhlaq.org/privacy
- App Privacy answers (data collected: name, email, learning progress;
  no tracking).
- Age rating questionnaire. Choosing the **Kids** category adds strict rules
  (no outside links without a parental gate, no third-party analytics/ads);
  a general Education category with a 4+ rating avoids them.
- Review notes with a working demo login for each role (learner, parent,
  teacher), like the Play review accounts.
- Export compliance is answered in `Info.plist`
  (`ITSAppUsesNonExemptEncryption = false`, the app only uses standard
  HTTPS).

## E. Test on a real iPhone before submitting

Login (email, Google, Apple), registration, Journey map and missions,
audio playback, PDF book reader, share, Urdu right-to-left screens, small
(iPhone SE) and large screens, and account deletion.
