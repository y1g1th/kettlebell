import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  QrCode,
  Share,
  Smartphone,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import { isIosDevice, isStandaloneApp } from '../utils/iosPlatform';

interface IosInstallModalProps {
  open: boolean;
  onClose: () => void;
}

interface LanInfoResponse {
  port: number;
  urls: string[];
  primaryUrl: string | null;
}

export const IosInstallModal: React.FC<IosInstallModalProps> = ({
  open,
  onClose,
}) => {
  const [urls, setUrls] = useState<string[]>([]);
  const [selectedUrl, setSelectedUrl] = useState<string>(
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5186'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const onIos = isIosDevice();
  const standalone = isStandaloneApp();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    fetch('./api/lan-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LanInfoResponse | null) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.urls) && data.urls.length > 0) {
          setUrls(data.urls);
          setSelectedUrl(data.primaryUrl || data.urls[0]);
        }
      })
      .catch(() => {
        // Static/Capacitor mode: keep current origin
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !selectedUrl) return;
    let cancelled = false;
    QRCode.toDataURL(selectedUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#050811',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, selectedUrl]);

  if (!open) return null;

  const isLocalhostOnly =
    selectedUrl.includes('localhost') || selectedUrl.includes('127.0.0.1');

  const handleCopy = () => {
    navigator.clipboard?.writeText(selectedUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/25 to-orange-500/25 border border-sky-400/40 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                iPhone Uygulaması Kurulumu (iOS)
              </h2>
              <p className="text-[11px] text-slate-400">
                Tam ekran, Dynamic Island uyumlu ve çevrimdışı iPhone uygulaması
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {standalone ? (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-emerald-300">
                  iPhone Tam Ekran Uygulama Modu Aktif!
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Iron Atlas 3D şu anda ana ekranından tam ekran ve çevrimdışı önbellek destekli olarak çalışıyor.
                </p>
              </div>
            </div>
          ) : onIos ? (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/15 to-orange-500/15 border border-sky-400/40 space-y-3">
              <div className="text-sm font-extrabold text-white">
                iPhone Ana Ekranına Uygulama Olarak Ekle (3 Adım)
              </div>
              <ol className="space-y-2 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Safari alt çubuğundaki <strong className="text-sky-300 inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Paylaş</strong> simgesine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Menüyü hafifçe aşağı kaydır ve <strong className="text-orange-300">&ldquo;Ana Ekrana Ekle&rdquo; (Add to Home Screen)</strong> seçeneğine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Sağ üstten <strong>Ekle</strong> de. Artık ana ekranından tarayıcı çubukları olmadan gerçek uygulama gibi açılır!
                  </span>
                </li>
              </ol>
            </div>
          ) : null}

          {/* QR Code & Wi-Fi LAN Card */}
          <div className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex flex-col items-center justify-center">
              <div className="p-2.5 rounded-2xl bg-white shadow-xl">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="iPhone QR Kurulum Kodu"
                    className="w-44 h-44 object-contain"
                  />
                ) : (
                  <div className="w-44 h-44 flex items-center justify-center text-slate-700">
                    <QrCode className="w-16 h-16 animate-pulse" />
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-400 mt-2 text-center">
                iPhone Kamerasını Bu QR Koda Tut
              </span>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-300">
                <Wifi className="w-4 h-4 text-orange-400" />
                Aynı Wi-Fi Üzerinden 20 Saniyede Kur
              </div>
              <ol className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                <li>1. Bilgisayarın ve iPhone’un aynı Wi-Fi ağında olsun.</li>
                <li>
                  2. Windows’ta <code className="px-1.5 py-0.5 rounded bg-slate-950 text-cyan-300">IPHONE_KURULUM.bat</code> dosyasını çalıştır ve iPhone kamerasıyla soldaki QR kodu okut.
                </li>
                <li>
                  3. Safari’de açılınca <strong>Paylaş → Ana Ekrana Ekle</strong> yap. 177 kas &amp; 242 kemik önbelleğe alınır.
                </li>
              </ol>

              {/* URL Switcher + Copy */}
              <div className="space-y-1.5">
                {urls.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                    {urls.map((u) => (
                      <button
                        key={u}
                        onClick={() => setSelectedUrl(u)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          selectedUrl === u
                            ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800'
                        }`}
                      >
                        {u.replace('http://', '')}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={selectedUrl}
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 select-all"
                  />
                  <button
                    onClick={handleCopy}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>

                {isLocalhostOnly && (
                  <p className="text-[10px] text-amber-300">
                    Not: Şu an localhost üzerinden bakıyorsun. iPhone’dan açmak için klasördeki{' '}
                    <strong>IPHONE_KURULUM.bat</strong> dosyasını çalıştır; Wi-Fi IP adresin otomatik QR koda dönüşür.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Native Xcode / .ipa Pipeline Info */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
            <button
              onClick={() => setAdvancedOpen((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-200 hover:bg-slate-900"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Native Xcode Projesi (ios/) &amp; Otomatik .ipa Paketi (GitHub Actions)
              </span>
              {advancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {advancedOpen && (
              <div className="px-4 pb-4 space-y-2 text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80 pt-3">
                <p>
                  Apple politikaları gereği imzalı <code className="text-orange-300">.ipa</code> dosyaları yalnızca macOS / Xcode üzerinde derlenebilir. Ancak senin için projenin içine tam teşekküllü:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>
                    <strong>Native Capacitor iOS Projesi (<code className="text-cyan-300">ios/App/App.xcodeproj</code>):</strong> Ekran uyanık tutma (<code className="text-cyan-300">isIdleTimerDisabled = true</code>) ve opak Apple ikonlarıyla hazır.
                  </li>
                  <li>
                    <strong>Otomatik macOS Build Hattı (<code className="text-cyan-300">.github/workflows/ios-build-and-pwa.yml</code>):</strong> Projeyi GitHub’a gönderdiğinde hem kalıcı bir <strong>HTTPS Çevrimdışı iPhone Web Uygulaması</strong> (GitHub Pages) hem de Sideloadly / AltStore ile yüklenebilen <strong><code className="text-orange-300">Iron-Atlas-3D-iOS.ipa</code></strong> artefaktını otomatik üretir.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
