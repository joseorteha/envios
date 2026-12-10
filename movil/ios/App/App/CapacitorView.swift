import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        VistaTomaYVa()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// La vista web de la app con el gesto de iOS para regresar: deslizar desde el borde izquierdo
/// vuelve a la pantalla anterior (y deslizar desde el derecho avanza), como en Safari y las apps nativas.
class VistaTomaYVa: CAPBridgeViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
    }
}
