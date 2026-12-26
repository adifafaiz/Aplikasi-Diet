import { useState } from 'react';
import { Check, Copy, Download, MoreVertical, RefreshCw, Share, Smartphone, X } from 'lucide-react';

interface InstallModalProps {
  canInstall: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onClose: () => void;
}

export function InstallModal({
  canInstall,
  isInstalled,
  onInstallApp,
  onClose,
}: InstallModalProps) {
  const [copied, setCopied] = useState(false);

  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent);
  const currentUrl = window.location.href.split('?')[0];

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end justify-center animate-fade-in">
      <div className="w-full max-w-[440px] bg-[#160E10] border-t border-[#F0B429]/45 rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up text-[#F7F1E8]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="./icon-192.png"
              alt="Iron Healty"
              className="w-12 h-12 rounded-2xl border border-[#F0B429]/60 shadow-md"
            />
            <div>
              <h2 className="text-base font-extrabold text-[#F0B429]">Download Iron Healty</h2>
              <p className="text-xs text-[#C0ABAE]">
                Pasang langsung ke layar utama HP tanpa Play Store
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled ? (
          <div className="rounded-2xl bg-[#261A15] border border-[#F0B429]/40 p-4 text-center space-y-1.5">
            <p className="text-sm font-extrabold text-[#22D3EE]">
              ✓ Aplikasi sudah terpasang!
            </p>
            <p className="text-xs text-[#C0ABAE]">
              Kamu sudah membuka Iron Healty dalam mode aplikasi penuh.
            </p>
          </div>
        ) : canInstall ? (
          <div className="rounded-2xl bg-gradient-to-br from-[#341619] to-[#221618] border border-[#F0B429]/50 p-4 space-y-3">
            <p className="text-xs text-[#E2D4D1] leading-relaxed">
              Perangkatmu sudah siap memasang <strong>Iron Healty</strong>. Tekan tombol di bawah untuk menginstal langsung ke layar utama.
            </p>
            <button
              type="button"
              onClick={() => {
                onInstallApp();
                onClose();
              }}
              className="w-full rounded-2xl bg-[#F0B429] text-[#1A0D0E] py-3 text-sm font-extrabold flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
            >
              <Download className="w-4 h-4" /> Install Aplikasi Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#1E1416] border border-[#3B2529] p-4 space-y-2.5 text-xs">
              <p className="font-bold text-[#F0B429] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#22D3EE]" />
                {isIOS ? 'Cara Pasang di iPhone (Safari)' : 'Cara Pasang di HP Android (Chrome)'}
              </p>

              {isIOS ? (
                <ol className="space-y-1.5 text-[#E2D4D1] list-decimal list-inside leading-relaxed">
                  <li>
                    Pastikan halaman ini dibuka di browser <strong>Safari</strong>.
                  </li>
                  <li>
                    Ketuk ikon <Share className="w-3.5 h-3.5 inline text-[#22D3EE]" />{' '}
                    <strong>Bagikan (Share)</strong> di bawah.
                  </li>
                  <li>
                    Pilih <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-1.5 text-[#E2D4D1] list-decimal list-inside leading-relaxed">
                  <li>
                    Pastikan dibuka di <strong>Google Chrome</strong> (bukan browser WA/IG).
                  </li>
                  <li>
                    Ketuk menu <MoreVertical className="w-3.5 h-3.5 inline text-[#F0B429]" />{' '}
                    <strong>titik tiga</strong> di kanan atas.
                  </li>
                  <li>
                    Pilih <strong>Instal aplikasi</strong> (atau <strong>Tambahkan ke layar utama</strong>).
                  </li>
                </ol>
              )}
            </div>

            <div className="rounded-2xl bg-[#30220E] border border-[#634818] p-3 text-[11px] text-[#F5D68E] leading-relaxed">
              💡 Jika tulisan masih <em>"tidak dapat diinstal"</em>, tekan <strong>Muat Ulang</strong> di bawah (atau tunggu deploy GitHub Pages terbaru selesai) lalu coba lagi.
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="rounded-2xl bg-[#1E1416] border border-[#3B2529] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22D3EE]" /> Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#F0B429]" /> Salin Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-2xl bg-[#C81D25] text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
