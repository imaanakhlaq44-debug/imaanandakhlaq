# iPhone (App Store) release checklist

Status on 5 Dec 2026: the iOS Runner project exists (bundle ID
`com.imaanakhlaq`, iOS 15+, iPhone and iPad). It has never been built,
signed or uploaded. Windows cannot build iOS; a Mac with Xcode or a cloud
Mac build service (Codemagic, GitHub Actions macOS runner) is required.

## A. Code changes Apple review will require

1. **Delete my account inside the app** (App Review 5.1.1(v)). Anyone who
   can register in the app must be able to delete that account from inside
   the app. Today only school/super admins can delete families
   (`deleteFamilyAccounts`) and teachers (`deleteTeacherAccount`). Needed:
   a callable that deletes the caller's own Auth user and Firestore data,
   plus a "Delete account" item in the learner/parent menu with a confirm
   step.
2. **Sign in with Apple** (App Review 4.8). The app offers Google sign-in,
   so it must also offer Sign in with Apple (or an equivalent private
   login). Needed: `sign_in_with_apple` (or Firebase Auth's Apple provider),
   the Apple provider enabled in Firebase Auth, and the "Sign in with
   Apple" capability on the Runner target.
3. **No purchases on iOS yet.** Billing only runs on Android
   (`entitlement.dart`) and courses are free (`coursesFree = true`), so the
   first iOS release has no paywall. If subscriptions are switched on later,
   iOS must use App Store in-app purchase (StoreKit) with its own products
   and server verification. Do not show a Google Play price or a link to an
   outside payment page on iPhone.

## B. Accounts and console setup (owner does these)

1. Apple Developer Program membership (USD 99/year), organisation account
   preferred for an app aimed at children and schools (needs a D-U-N-S
   number).
2. App Store Connect: create the app with bundle ID `com.imaanakhlaq`.
3. Firebase console: add an iOS app with bundle ID `com.imaanakhlaq` to the
   existing project, enable Google and Apple sign-in, download
   `GoogleService-Info.plist`. Keep it out of git (already in
   `ios/.gitignore`).
4. Google Cloud: the iOS OAuth client is created by Firebase when the iOS app
   is added; check it appears in the plist (`CLIENT_ID`).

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
