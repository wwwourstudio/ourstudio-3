import Foundation
import LocalAuthentication
import Security

let tag = Data("world.ourstudio.owner-source.v1".utf8)
func fail(_ message: String) -> Never { FileHandle.standardError.write(Data((message + "\n").utf8)); exit(1) }
func authenticate(_ reason: String) -> LAContext {
    let context = LAContext()
    var error: NSError?
    guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error), context.biometryType == .touchID else { fail("Touch ID is unavailable on this device.") }
    let done = DispatchSemaphore(value: 0)
    var authorized = false
    context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { success, _ in authorized = success; done.signal() }
    done.wait()
    guard authorized else { fail("Touch ID was not approved.") }
    return context
}
func query(_ context: LAContext) -> [String: Any] {
    return [kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: tag, kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecReturnRef as String: true, kSecUseAuthenticationContext as String: context]
}
func publicBytes(_ key: SecKey) -> Data {
    guard let pub = SecKeyCopyPublicKey(key), let external = SecKeyCopyExternalRepresentation(pub, nil) as Data?, external.count == 65 else { fail("Secure Enclave public key unavailable.") }
    return external
}
let args = CommandLine.arguments
if args.count == 2 && args[1] == "enroll" {
    // Explicitly invoked by the local Mac owner, never automatically from a web request.
    let context = authenticate("Enroll this Mac for OurStudio source editing")
    var item: CFTypeRef?
    let status = SecItemCopyMatching(query(context) as CFDictionary, &item)
    guard status == errSecItemNotFound else { fail("An enrolled key already exists or could not be checked. No key was replaced.") }
    guard let access = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenUnlockedThisDeviceOnly, [.privateKeyUsage, .biometryCurrentSet], nil) else { fail("Secure Enclave access policy unavailable.") }
    let attrs: [String: Any] = [kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecAttrKeySizeInBits as String: 256, kSecAttrTokenID as String: kSecAttrTokenIDSecureEnclave, kSecPrivateKeyAttrs as String: [kSecAttrIsPermanent as String: true, kSecAttrApplicationTag as String: tag, kSecAttrAccessControl as String: access]]
    guard let key = SecKeyCreateRandomKey(attrs as CFDictionary, nil) else { fail("Secure Enclave enrollment failed.") }
    print(publicBytes(key).base64EncodedString())
} else if args.count == 3 && args[1] == "sign" {
    guard let challenge = Data(base64Encoded: args[2]), challenge.count >= 48, challenge.count <= 2048 else { fail("Invalid source-session challenge.") }
    let context = authenticate("Authorize this OurStudio source session")
    var item: CFTypeRef?
    guard SecItemCopyMatching(query(context) as CFDictionary, &item) == errSecSuccess, let item = item else { fail("Enrolled Secure Enclave key unavailable.") }
    guard CFGetTypeID(item) == SecKeyGetTypeID() else { fail("Enrolled key unavailable.") }
    let key = item as! SecKey
    guard let signature = SecKeyCreateSignature(key, .ecdsaSignatureMessageX962SHA256, challenge as CFData, nil) as Data? else { fail("Secure Enclave signature unavailable.") }
    print(signature.base64EncodedString())
} else { fail("Use enroll or sign with a single exact challenge.") }
