# Report digital signatures and evidence maps

## Sign an issued report using an RSA DSC token

The browser cannot directly access arbitrary USB DSC middleware. The app supports a detached file-based PKCS#11 workflow. The signing key stays on the token, not in IndexedDB. Aadhaar eSign is excluded.

1. As the issuing officer, open Reports, select a newly issued Final report, and download its signing payload.
2. Install the DSC vendor's PKCS#11 driver and OpenSC's pkcs11-tool. Use the actual module path (DLL on Windows, shared library on Linux). List token objects and select the matching signing key/certificate IDs:
   ```sh
   pkcs11-tool --module "PATH_TO_VENDOR_MODULE" --login --list-objects
   pkcs11-tool --module "PATH_TO_VENDOR_MODULE" --list-mechanisms
   pkcs11-tool --module "PATH_TO_VENDOR_MODULE" --login --read-object --type cert --id CERT_ID --output-file signer.der
   pkcs11-tool --module "PATH_TO_VENDOR_MODULE" --login --sign --id KEY_ID --mechanism SHA256-RSA-PKCS --input-file report-ID-v1.payload.json --output-file report.sig
   ```
   Enter the PIN only in the vendor/tool prompt. Never place the PIN in a script or upload it. Requires an RSA token supporting SHA256-RSA-PKCS and a key of at least 2048 bits. Use actual downloaded filename, IDs and module path.
   Alternatively, run the included local DSC helper from the repository root:
   ```sh
   node client/scripts/sign-dsc.mjs "report-ID-v1.payload.json" "PATH_TO_VENDOR_MODULE" KEY_ID CERT_ID "new-signature-output"
   ```
   It reads the public certificate, invokes the token signing operation, and verifies the resulting signature before producing the two import files. The output directory must not already exist. It uses the interactive token PIN prompt and opens no local network port. Some vendor tokens require login even to read certificates; in that case use the manual commands above.
3. Import signer.der and report.sig in the report's Digital signature panel and select Verify and attach signature.
4. Reopen the report and select Verify signature to check the current frozen record. Download the signature record and payload for independent verification. The record contains base64 raw signature and DER certificate, SHA-256 certificate fingerprint, and local attachment metadata.

The app signs the exact UTF-8 payload (including its final newline), which contains a SHA-256 digest of the canonical frozen issued record, excluding the detached signature field. It does not sign PDF/Word/Excel bytes. Changes to the report or snapshot invalidate verification. Existing legacy Final reports with no frozen snapshot cannot be signed. Issuing remains separate from signing so existing workflows do not break.

**Trust boundary:** a matching signature proves possession of the corresponding private key, not that the certificate is issued by a trusted CA, belongs to the logged-in officer, is unexpired, or is unrevoked. The browser deliberately never labels it trusted. Production requires approved CA roots, certificate chain and revocation checks, signer identity mapping, trusted timestamping, secure central records and appropriate PDF/CMS signing if required. Direct token auto-detection and vendor middleware integration need real hardware and deployment configuration. Do not use this prototype as legal certification.

For independent trust checks with approved roots/intermediates, convert the certificate to PEM using OpenSSL, then use the department's approved certificate verification and revocation process. For raw cryptographic verification: `openssl x509 -inform DER -in signer.der -pubkey -noout > signer.pub.pem`, then `openssl dgst -sha256 -verify signer.pub.pem -signature report.sig report-ID-v1.payload.json`.

OpenSC reference: https://github.com/OpenSC/OpenSC/wiki/Using-pkcs11-tool-and-OpenSSL

## Evidence map

Audit Execution > audit > Evidence > Upload Evidence > Capture current location > View location map. The same button appears on saved evidence with coordinates. The embedded OpenStreetMap map needs no key or paid API. It is opt-in because viewing it transmits the recorded coordinates to OpenStreetMap; do not open it for confidential locations without authorization. Coordinates remain visible offline; map imagery requires internet. Public service usage is subject to OpenStreetMap policies and availability; production may require an approved/self-hosted map provider.

https://wiki.openstreetmap.org/wiki/Export
https://www.openstreetmap.org/copyright
