import AppKit
import CoreGraphics
import Darwin
import Foundation

let usage = """
用法:
  winshot <应用名或 bundle id> [输出路径]
  winshot --list [应用名或 bundle id]
  winshot --id <窗口 id> [输出路径]
"""

struct WinshotError: LocalizedError {
    let message: String

    init(_ message: String) {
        self.message = message
    }

    var errorDescription: String? { message }
}

enum Command {
    case help
    case list(String?)
    case captureApplication(String, String?)
    case captureID(CGWindowID, String?)

    init(_ arguments: [String]) throws {
        guard let first = arguments.first, arguments.allSatisfy({ !$0.isEmpty }) else {
            throw WinshotError(usage)
        }

        switch first {
        case "-h" where arguments.count == 1, "--help" where arguments.count == 1:
            self = .help
        case "--list" where arguments.count <= 2:
            self = .list(arguments.dropFirst().first)
        case "--id" where (2...3).contains(arguments.count):
            guard let id = CGWindowID(arguments[1]), id != kCGNullWindowID else {
                throw WinshotError("窗口 id 必须是正整数。")
            }
            self = .captureID(id, arguments.dropFirst(2).first)
        case _ where !first.hasPrefix("-") && arguments.count <= 2:
            self = .captureApplication(first, arguments.dropFirst().first)
        default:
            throw WinshotError(usage)
        }
    }
}

struct Window {
    let id: CGWindowID
    let application: String
    let applicationNames: [String]
    let title: String?
    let size: CGSize

    init?(_ info: [String: Any]) {
        guard info[kCGWindowLayer as String] as? Int == 0,
              let id = info[kCGWindowNumber as String] as? CGWindowID,
              id != kCGNullWindowID,
              let pid = info[kCGWindowOwnerPID as String] as? pid_t,
              let bounds = info[kCGWindowBounds as String] as? [String: Any],
              let rect = CGRect(dictionaryRepresentation: bounds as CFDictionary),
              rect.width > 0, rect.height > 0 else { return nil }

        let app = NSRunningApplication(processIdentifier: pid)
        let names = [
            app?.bundleURL?.deletingPathExtension().lastPathComponent,
            info[kCGWindowOwnerName as String] as? String,
            app?.localizedName,
            app?.bundleIdentifier,
        ].compactMap { $0 }.filter { !$0.isEmpty }

        self.id = id
        application = names.first ?? "PID \(pid)"
        applicationNames = names
        title = info[kCGWindowName as String] as? String
        size = rect.size
    }

    var area: CGFloat { size.width * size.height }

    func matches(_ name: String) -> Bool {
        applicationNames.contains { $0.caseInsensitiveCompare(name) == .orderedSame }
    }
}

func visibleWindows() throws -> [Window] {
    let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    guard let info = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else {
        throw WinshotError("无法读取当前图形会话的窗口列表。")
    }
    return info.compactMap(Window.init)
}

func printWindows(_ windows: [Window]) {
    print("ID\t应用\t标题\t尺寸 (pt)")
    for window in windows {
        let size = String(format: "%gx%g", Double(window.size.width), Double(window.size.height))
        let fields = [String(window.id), window.application, window.title ?? "", size]
        print(fields.map { $0.components(separatedBy: .controlCharacters).joined(separator: " ") }
            .joined(separator: "\t"))
    }
}

func defaultOutput(for window: Window) -> URL {
    let application = window.application.components(
        separatedBy: CharacterSet.controlCharacters.union(CharacterSet(charactersIn: "/\\:"))
    ).joined(separator: "-")
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = "yyyyMMdd-HHmmss-SSS"
    let timestamp = formatter.string(from: Date())
    let directory: URL
    if let tmpdir = ProcessInfo.processInfo.environment["TMPDIR"], !tmpdir.isEmpty {
        directory = URL(fileURLWithPath: tmpdir, isDirectory: true)
    } else {
        directory = FileManager.default.temporaryDirectory
    }
    return directory.appendingPathComponent("winshot-\(application)-\(timestamp).png")
}

func capture(_ window: Window, to path: String?) throws {
    guard CGPreflightScreenCaptureAccess() else {
        throw WinshotError("当前进程没有屏幕录制权限。")
    }

    let output = path.map { URL(fileURLWithPath: $0).absoluteURL } ?? defaultOutput(for: window)
    let files = FileManager.default
    let staging = try files.url(
        for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: output, create: true
    )
    defer { try? files.removeItem(at: staging) }
    let image = staging.appendingPathComponent("capture.png")

    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture")
    process.arguments = ["-x", "-o", "-l", String(window.id), image.path]
    try process.run()
    process.waitUntilExit()
    guard process.terminationStatus == 0, files.fileExists(atPath: image.path) else {
        throw WinshotError("截取窗口 \(window.id) 失败（screencapture 退出码 \(process.terminationStatus)）。")
    }

    let status = path == nil
        ? renamex_np(image.path, output.path, UInt32(RENAME_EXCL))
        : rename(image.path, output.path)
    guard status == 0 else {
        throw NSError(domain: NSPOSIXErrorDomain, code: Int(errno), userInfo: [NSFilePathErrorKey: output.path])
    }
    print(output.path)
}

func run(_ command: Command) throws {
    if case .help = command {
        print(usage)
        return
    }

    let windows = try visibleWindows()
    switch command {
    case .help:
        break
    case let .list(application):
        let matches = application.map { name in windows.filter { $0.matches(name) } } ?? windows
        guard !matches.isEmpty else {
            throw WinshotError(application.map { "应用「\($0)」没有在屏幕上的普通窗口。" }
                ?? "当前屏幕上没有普通窗口。")
        }
        printWindows(matches)
    case let .captureApplication(application, path):
        guard let window = windows.filter({ $0.matches(application) }).max(by: { $0.area < $1.area }) else {
            throw WinshotError("应用「\(application)」没有在屏幕上的普通窗口。")
        }
        try capture(window, to: path)
    case let .captureID(id, path):
        guard let window = windows.first(where: { $0.id == id }) else {
            throw WinshotError("窗口 \(id) 不在当前屏幕的普通窗口列表中。")
        }
        try capture(window, to: path)
    }
}

do {
    try run(Command(Array(CommandLine.arguments.dropFirst())))
} catch {
    FileHandle.standardError.write(Data("winshot: \(error.localizedDescription)\n".utf8))
    exit(EXIT_FAILURE)
}
