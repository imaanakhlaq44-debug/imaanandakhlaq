# iPhone (App Store) release checklist

Status on 5 Dec 2026: the iOS Runner project exists (bundle ID
`com.imaanakhlaq`, iOS 15+, iPhone only for the first release). It has never been built,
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
3. **Journey paywall on iPhone (BLOCKER, owner decision).** Courses are
   free (`coursesFree = true`), but the Learning Journey locks levels after
   `_lastOpenLevel` unless `Entitlement.active` (`journey_screen.dart`), and
   the paywall tells iPhone users "Subscriptions are bought in the Android
   app from Google Play" (`paywall.dart`). App Review rejects that
   (guidelines 3.1.1 and 3.1.3). Before submitting, pick one:
   a) open every Journey level on iOS; or
   b) on iOS show only the free levels with no subscribe text or buttons; or
   c) add App Store in-app purchase (StoreKit) products with server
   verification, like `verifyPlaySubscription`.
   Never show a Google Play price or an outside payment link on iPhone.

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

- DONE in App Store Connect (5 Dec 2026): description, promotional text,
  keywords, support/marketing URLs, version 2.0.2, copyright, subtitle,
  categories Education + Books, privacy policy URL, 6.9" iPhone screenshots.
  The app is iPhone only (`TARGETED_DEVICE_FAMILY = 1`), so no iPad
  screenshots are needed; the web app shows a phone frame on wide screens,
  so it cannot supply real iPad screenshots.
- App Privacy: answers saved (name, email, phone, other user content, user
  ID, device ID for push, product interaction; all for App Functionality,
  linked to the user, no tracking). **Owner must press Publish.**
- Age rating: DONE, 4+ (parental controls yes; everything else none/no;
  not "Made for Kids", which would add the strict Kids category rules).
- Content Rights (App Information): owner to answer whether the app uses
  third-party content (Qur'an recitations, voices, book texts) and confirm
  the rights to it.
- EU trader status (Business section): Account Holder or Admin.
- Review notes with a working demo login for each role (learner, parent,
  teacher), like the Play review accounts.
- Export compliance is answered in `Info.plist`
  (`ITSAppUsesNonExemptEncryption = false`, the app only uses standard
  HTTPS).

## E. Test on a real iPhone before submitting

Login (email, Google, Apple), registration, Journey map and missions,
audio playback, PDF book reader, share, Urdu right-to-left screens, small
(iPhone SE) and large screens, and account deletion.
