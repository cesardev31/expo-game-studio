
interface QRCodeModalProps {
  qrCode: string | null;
  onClose: () => void;
}

export function QRCodeModal({ qrCode, onClose }: QRCodeModalProps) {
  if (!qrCode) return null;

  return (
    <div className="qr-modal-overlay" onClick={onClose}>
      <div className="qr-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="qr-modal-header">
          <h3>Scan with Expo Go</h3>
          <button className="qr-close-btn" onClick={onClose}>×</button>
        </div>
        <div className="qr-code-container">
          <img src={`data:image/png;base64,${qrCode}`} alt="Expo Go QR Code" />
        </div>
        <div className="qr-modal-footer">
          <p>1. Install Expo Go on your mobile device</p>
          <p>2. Scan this QR code with the Expo Go app</p>
          <p>3. Your app will load on your device</p>
        </div>
      </div>
    </div>
  );
}
