import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
#if NAVIGATION_DIAGNOSTICS
    private var navigationObserver: NSObjectProtocol?
#endif

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.willConnect")
        if navigationObserver == nil {
            navigationObserver = NavigationDiagnostics.observePolicyActions()
        }
#endif

        window = UIWindow(windowScene: windowScene)
#if NAVIGATION_DIAGNOSTICS
        window?.rootViewController = DiagnosticCAPBridgeViewController()
#else
        window?.rootViewController = CAPBridgeViewController()
#endif
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.didBecomeActive")
#endif
    }

    func sceneWillResignActive(_ scene: UIScene) {
#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.willResignActive")
        NavigationDiagnostics.flush()
#endif
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.didEnterBackground")
        NavigationDiagnostics.flush()
#endif
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.willEnterForeground")
#endif
    }

    func sceneDidDisconnect(_ scene: UIScene) {
#if NAVIGATION_DIAGNOSTICS
        NavigationDiagnostics.record(event: "scene.didDisconnect")
        NavigationDiagnostics.flush()
        if let navigationObserver {
            NotificationCenter.default.removeObserver(navigationObserver)
            self.navigationObserver = nil
        }
#endif
    }

    deinit {
#if NAVIGATION_DIAGNOSTICS
        if let navigationObserver {
            NotificationCenter.default.removeObserver(navigationObserver)
        }
#endif
    }
}
