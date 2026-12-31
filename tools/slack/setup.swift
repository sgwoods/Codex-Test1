import Foundation
import Security

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

guard isatty(STDIN_FILENO) == 1,
      let input = getpass("Aurora bot token (hidden): ") else { fail("Use an interactive terminal.") }
let token = String(cString: input)
guard token.hasPrefix("xoxb-"), token.count > 20, token.count < 127,
      !token.contains(where: { $0.isWhitespace }) else { fail("Expected a standard xoxb bot token.") }
let item: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "Aurora Commander Slack",
    kSecAttrAccount as String: "C0AKM7KBW8N",
    kSecValueData as String: Data(token.utf8)
]
let status = SecItemAdd(item as CFDictionary, nil)
if status == errSecDuplicateItem { fail("Entry exists; use Keychain Access to review or rotate it.") }
guard status == errSecSuccess else { fail("Keychain error: \(status)") }
print("Stored. Run the read-only check next.")
