#if NAVIGATION_DIAGNOSTICS
import Capacitor
import Foundation
import OSLog
import UIKit
import WebKit

enum NavigationDiagnostics {
    private static let expectedHost = "agency-os-orbit.lovable.app"
    private static let maximumBytes = 32 * 1024
    private static let maximumEvents = 100
    private static let maximumLineBytes = 1024

    private static let logger = Logger(
        subsystem: Bundle.main.bundleIdentifier ?? "com.crmos.app",
        category: "NavigationDiagnostics"
    )
    private static let writeQueue = DispatchQueue(
        label: "com.crmos.app.navigation-diagnostics"
    )
    private static let logURL = FileManager.default
        .urls(for: .documentDirectory, in: .userDomainMask)
        .first?
        .appendingPathComponent("navigation-diagnostics.jsonl")

    private static var bytesWritten: Int = {
        guard
            let logURL,
            let attributes = try? FileManager.default.attributesOfItem(atPath: logURL.path),
            let size = attributes[.size] as? NSNumber
        else {
            return 0
        }
        return size.intValue
    }()

    private static var emittedEvents = 0

    static func observePolicyActions() -> NSObjectProtocol {
        NotificationCenter.default.addObserver(
            forName: .capacitorDecidePolicyForNavigationAction,
            object: nil,
            queue: .main
        ) { notification in
            guard let action = notification.object as? WKNavigationAction else {
                record(event: "policy.notification.invalid-payload")
                return
            }
            recordNavigationAction(event: "policy.notification", action: action)
        }
    }

    static func recordNavigationAction(event: String, action: WKNavigationAction) {
        let frameState: String
        if let targetFrame = action.targetFrame {
            frameState = targetFrame.isMainFrame ? "main" : "subframe"
        } else {
            frameState = "nil-new-window"
        }

        record(
            event: event,
            url: action.request.url,
            navigationType: navigationTypeName(action.navigationType),
            targetFrameState: frameState
        )
    }

    static func record(
        event: String,
        url: URL? = nil,
        navigationType: String? = nil,
        targetFrameState: String? = nil,
        errorCode: Int? = nil
    ) {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

        var fields: [String: Any] = [
            "timestampUTC": formatter.string(from: Date()),
            "uptimeSeconds": ProcessInfo.processInfo.systemUptime,
            "event": event
        ]

        if let safeURL = sanitizedURL(url) {
            fields["url"] = safeURL
        }
        if let navigationType {
            fields["navigationType"] = navigationType
        }
        if let targetFrameState {
            fields["targetFrame"] = targetFrameState
        }
        if let errorCode {
            fields["errorCode"] = errorCode
        }

        guard
            let encoded = try? JSONSerialization.data(
                withJSONObject: fields,
                options: [.sortedKeys]
            ),
            encoded.count + 1 <= maximumLineBytes
        else {
            return
        }

        var line = encoded
        line.append(0x0A)
        let logMessage = String(data: encoded, encoding: .utf8) ?? "{}"

        writeQueue.async {
            guard emittedEvents < maximumEvents,
                  bytesWritten + line.count <= maximumBytes
            else {
                return
            }

            emittedEvents += 1
            logger.notice("\(logMessage, privacy: .public)")

            guard let logURL else { return }

            if !FileManager.default.fileExists(atPath: logURL.path) {
                _ = FileManager.default.createFile(
                    atPath: logURL.path,
                    contents: nil,
                    attributes: nil
                )
            }

            guard let handle = try? FileHandle(forWritingTo: logURL) else {
                return
            }
            defer { try? handle.close() }

            do {
                try handle.seekToEnd()
                try handle.write(contentsOf: line)
                bytesWritten += line.count
            } catch {
                // Do not log raw filesystem errors.
            }
        }
    }

    static func flush() {
        writeQueue.sync {}
    }

    private static func sanitizedURL(_ url: URL?) -> String? {
        guard
            let url,
            let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        else {
            return url == nil ? nil : "<invalid-url>"
        }

        let scheme = components.scheme ?? "<no-scheme>"
        let host = components.host?.lowercased()
        let safeHost = host == expectedHost ? expectedHost : "<external-host>"
        let pathDepth = components.path.split(separator: "/").count

        // Do not include credentials, query, fragment, hostnames outside the
        // known app host, or path contents.
        return "\(scheme)://\(safeHost)/<path-segments:\(pathDepth)>"
    }

    private static func navigationTypeName(_ type: WKNavigationType) -> String {
        switch type {
        case .linkActivated: return "linkActivated"
        case .formSubmitted: return "formSubmitted"
        case .backForward: return "backForward"
        case .reload: return "reload"
        case .formResubmitted: return "formResubmitted"
        case .other: return "other"
        @unknown default: return "unknown-\(type.rawValue)"
        }
    }
}

final class DiagnosticCAPBridgeViewController: CAPBridgeViewController {
    private var delegateProxy: CapacitorWebViewDelegateProxy?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()

        guard
            let webView,
            let originalNavigationDelegate = webView.navigationDelegate as? NSObject,
            let originalUIDelegate = webView.uiDelegate as? NSObject
        else {
            NavigationDiagnostics.record(event: "webview.proxy.install-failed")
            return
        }

        let proxy = CapacitorWebViewDelegateProxy(
            navigationDelegate: originalNavigationDelegate,
            uiDelegate: originalUIDelegate
        )
        delegateProxy = proxy
        webView.navigationDelegate = proxy
        webView.uiDelegate = proxy

        NavigationDiagnostics.record(event: "webview.proxy.installed")
    }
}

private final class CapacitorWebViewDelegateProxy: NSObject,
    WKNavigationDelegate,
    WKUIDelegate
{
    private let originalNavigationDelegate: NSObject
    private let originalUIDelegate: NSObject

    init(navigationDelegate: NSObject, uiDelegate: NSObject) {
        originalNavigationDelegate = navigationDelegate
        originalUIDelegate = uiDelegate
        super.init()
    }

    override func responds(to selector: Selector!) -> Bool {
        super.responds(to: selector)
            || originalNavigationDelegate.responds(to: selector)
            || originalUIDelegate.responds(to: selector)
    }

    override func forwardingTarget(for selector: Selector!) -> Any? {
        if originalNavigationDelegate.responds(to: selector) {
            return originalNavigationDelegate
        }
        if originalUIDelegate.responds(to: selector) {
            return originalUIDelegate
        }
        return super.forwardingTarget(for: selector)
    }

    func webView(
        _ webView: WKWebView,
        didStartProvisionalNavigation navigation: WKNavigation!
    ) {
        NavigationDiagnostics.record(
            event: "webview.didStartProvisionalNavigation",
            url: webView.url
        )
        (originalNavigationDelegate as? WKNavigationDelegate)?
            .webView?(webView, didStartProvisionalNavigation: navigation)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        NavigationDiagnostics.record(
            event: "webview.didFinish",
            url: webView.url
        )
        (originalNavigationDelegate as? WKNavigationDelegate)?
            .webView?(webView, didFinish: navigation)
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        let nsError = error as NSError
        let failingURL = (nsError.userInfo[NSURLErrorFailingURLStringErrorKey] as? String)
            .flatMap(URL.init(string:))

        NavigationDiagnostics.record(
            event: "webview.didFailProvisionalNavigation",
            url: failingURL ?? webView.url,
            errorCode: nsError.code
        )
        (originalNavigationDelegate as? WKNavigationDelegate)?
            .webView?(
                webView,
                didFailProvisionalNavigation: navigation,
                withError: error
            )
    }

    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        NavigationDiagnostics.recordNavigationAction(
            event: "ui.createWebViewWith",
            action: navigationAction
        )

        guard let original = originalUIDelegate as? WKUIDelegate else {
            return nil
        }
        return original.webView?(
            webView,
            createWebViewWith: configuration,
            for: navigationAction,
            windowFeatures: windowFeatures
        ) ?? nil
    }
}
#endif
