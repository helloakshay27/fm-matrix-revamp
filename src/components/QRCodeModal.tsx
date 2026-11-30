import React from 'react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X } from 'lucide-react';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  qrCode: string;
  serviceName?: string;
  site?: string;
  title?: string;
  assetId?: string | number;
  assetNumber?: string;
  handleDownloadQR?: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  qrCode,
  serviceName,
  site,
  title = "QR Code",
  assetId,
  assetNumber,
  handleDownloadQR,
}) => {
  const handleDownload = async () => {
    if (!qrCode) return;

    const fileName = `${serviceName.replace(/\s+/g, '_')}_QRCode.png`;

    try {
      const response = await fetch(qrCode, { mode: 'cors' });
      if (!response.ok) throw new Error('Fetch failed');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      // fallback if blob fails
      const fallbackLink = document.createElement('a');
      fallbackLink.href = qrCode;
      fallbackLink.setAttribute('download', fileName);
      fallbackLink.setAttribute('target', '_blank');
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      document.body.removeChild(fallbackLink);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="w-[calc(100%-2rem)] max-w-[660px] rounded-[24px] border border-[rgba(26,26,24,0.12)] !bg-white p-8 shadow-[0_8px_40px_rgba(26,26,24,0.16)]"
        overlayClassName="bg-black/30 backdrop-blur-[2px]"
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[#1A1A18]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR code dialog"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#888780] transition-colors hover:bg-[#F5F4F0] hover:text-[#1A1A18]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex min-h-[276px] w-full items-center justify-center rounded-2xl border border-[rgba(26,26,24,0.09)] bg-white p-4">
            {qrCode ? (
              <img
                src={qrCode}
                alt={`${serviceName || title} QR Code`}
                className="h-[230px] w-[230px] object-contain"
              />
            ) : (
              <p className="text-sm text-gray-500">QR code not available</p>
            )}
          </div>

          <div className="space-y-1 text-center">
            <div className="text-sm font-semibold text-[#1A1A18]">{serviceName}</div>
            {assetId !== undefined ? (
              <div className="text-xs text-[#888780]">
                Asset ID {assetId}{assetNumber ? ` · ${assetNumber}` : ""}
              </div>
            ) : site ? (
              <div className="text-xs text-[#888780]">{site}</div>
            ) : null}
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 rounded-[10px] border-[rgba(26,26,24,0.12)] px-5 text-sm font-semibold text-[#1A1A18] hover:bg-[#F7F6F2]"
            >
              Close
            </Button>
            {qrCode && (
              <Button
                type="button"
                onClick={handleDownloadQR || handleDownload}
                className="h-11 gap-2 rounded-[10px] bg-[#1A1A18] px-5 text-sm font-semibold text-white hover:bg-[#12100E]"
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
