"""Generate local Firebase and Google Sign-In configuration for the iOS app."""

import argparse
import json
import plistlib
import re
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("firebase_plist", type=Path)
    args = parser.parse_args()
    with args.firebase_plist.open("rb") as source:
        firebase = plistlib.load(source)

    if firebase.get("BUNDLE_ID") != "com.imaanakhlaq":
        parser.error("The Firebase iOS app must use bundle ID com.imaanakhlaq.")
    required = ("API_KEY", "GOOGLE_APP_ID", "GCM_SENDER_ID", "PROJECT_ID")
    for name in required:
        if not isinstance(firebase.get(name), str) or not firebase[name]:
            parser.error(f"Missing iOS Firebase value: {name}")

    client = firebase.get("CLIENT_ID", "")
    reversed_client = firebase.get("REVERSED_CLIENT_ID", "")
    if (
        not isinstance(client, str)
        or not re.fullmatch(r"[0-9A-Za-z-]+\.apps\.googleusercontent\.com", client)
        or reversed_client != ".".join(reversed(client.split(".")))
    ):
        parser.error("Download the iOS plist with Google Sign-In enabled.")

    root = Path(__file__).resolve().parents[1]
    config = root / "config" / "firebase.ios.local.json"
    config.parent.mkdir(exist_ok=True)
    config.write_text(
        json.dumps(
            {
                "FIREBASE_IOS_API_KEY": firebase["API_KEY"],
                "FIREBASE_IOS_APP_ID": firebase["GOOGLE_APP_ID"],
                "FIREBASE_MESSAGING_SENDER_ID": firebase["GCM_SENDER_ID"],
                "FIREBASE_PROJECT_ID": firebase["PROJECT_ID"],
                "FIREBASE_STORAGE_BUCKET": firebase.get("STORAGE_BUCKET", ""),
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    (root / "ios" / "Flutter" / "GoogleSignIn.local.xcconfig").write_text(
        f"GOOGLE_IOS_CLIENT_ID = {client}\n"
        f"GOOGLE_IOS_REVERSED_CLIENT_ID = {reversed_client}\n",
        encoding="utf-8",
    )
    print("Local iPhone configuration prepared.")


if __name__ == "__main__":
    main()
