import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  Printer,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  QrCode as QrCodeIcon,
} from 'lucide-react';
import { RestaurantSettings } from '../../types/menu';
import { getDefaultMenuUrl, safeExternalUrl } from '../../lib/format';
import { BrandMark } from '../BrandMark';
import { VegIcon } from '../VegIcon';

interface QrCodeStudioProps {
  settings: RestaurantSettings;
}

export function QrCodeStudio({ settings }: QrCodeStudioProps) {
  const [targetUrl, setTargetUrl] = useState<string>(() => getDefaultMenuUrl());
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgString, setQrSvgString] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const validUrl = safeExternalUrl(targetUrl);

  useEffect(() => {
    let active = true;
    if (!validUrl) {
      setQrPngUrl('');
      setQrSvgString('');
      setError('Enter a valid URL starting with https:// or http://');
      return;
    }

    setError(null);

    Promise.all([
      QRCode.toDataURL(validUrl, {
        width: 1200,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#252522',
          light: '#FFFFFF',
        },
      }),
      QRCode.toString(validUrl, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#252522',
          light: '#FFFFFF',
        },
      }),
    ])
      .then(([png, svg]) => {
        if (!active) return;
        setQrPngUrl(png);
        setQrSvgString(svg);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to generate QR code.');
      });

    return () => {
      active = false;
    };
  }, [validUrl]);

  const downloadPng = () => {
    if (!qrPngUrl) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = 'abhinav-momos-palace-menu-qr.png';
    link.click();
  };

  const downloadSvg = () => {
    if (!qrSvgString) return;
    const blob = new Blob([qrSvgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'abhinav-momos-palace-menu-qr.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyUrl = async () => {
    if (!validUrl) return;
    await navigator.clipboard.writeText(validUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const isLocalhost =
    typeof targetUrl === 'string' &&
    (targetUrl.includes('localhost') || targetUrl.includes('127.0.0.1'));

  return (
    <div className="space-y-6">
      {/* Controls Card */}
      <div className="no-print rounded-3xl bg-white border border-charcoal/8 p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-charcoal flex items-center gap-2">
              <QrCodeIcon className="w-6 h-6 text-tomato" />
              <span>QR Code Studio</span>
            </h2>
            <p className="mt-1 text-sm text-charcoal-muted">
              Generates a real, permanent QR code pointing straight to your
              public digital menu — no customer login required.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted">
            Menu URL Encoded in QR Code
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://your-deployed-domain.com/#menu"
              className="flex-1 rounded-xl border border-charcoal/15 bg-ivory px-4 py-3 text-sm font-medium text-charcoal focus:border-tomato focus:outline-none"
            />
            <button
              type="button"
              onClick={copyUrl}
              disabled={!validUrl}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-xs font-semibold text-charcoal hover:bg-ivory disabled:opacity-50 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-forest" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
            {validUrl && (
              <a
                href={validUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest/25 bg-forest-light px-4 py-3 text-xs font-semibold text-forest hover:bg-forest hover:text-white transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Test Link</span>
              </a>
            )}
          </div>

          {isLocalhost && (
            <p className="text-xs font-medium text-saffron-dark bg-saffron-light border border-saffron/60 rounded-xl px-3.5 py-2.5">
              Note: You are currently previewing on localhost. Before printing
              table QR codes for customers, deploy this website and paste your
              live public URL (e.g. `https://abhinavmomospalace.com/#menu`)
              above.
            </p>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-tomato-light border border-tomato/30 px-4 py-2.5 text-xs font-semibold text-tomato-dark">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Download & Print Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={downloadPng}
            disabled={!qrPngUrl}
            className="inline-flex items-center gap-2 rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-tomato-dark disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG (HD)</span>
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            disabled={!qrSvgString}
            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-dark disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download SVG (Print)</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!qrPngUrl}
            className="inline-flex items-center gap-2 rounded-full border border-charcoal/20 bg-white px-6 py-3 text-sm font-semibold text-charcoal hover:bg-ivory disabled:opacity-50 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Table Standee</span>
          </button>
        </div>
      </div>

      {/* Printable Table-Tent Poster Preview */}
      <div className="flex justify-center">
        <div className="print-only-standee w-full max-w-[380px] flex flex-col items-center rounded-[2rem] border-2 border-forest bg-ivory p-8 text-center shadow-card-hover">
          <BrandMark className="w-14 h-14 mb-3" />
          <p className="font-devanagari text-sm font-semibold text-forest mb-1">
            {settings.greeting}
          </p>
          <h3 className="font-display text-2xl font-bold tracking-tight text-charcoal leading-tight">
            {settings.restaurant_name}
          </h3>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.22em] text-tomato">
            {settings.tagline}
          </p>

          <div className="mt-3 inline-flex items-center rounded-full bg-white px-3 py-1 border border-forest/15">
            <VegIcon label="100% Pure Vegetarian" />
          </div>

          {/* Crisp QR Box */}
          <div className="mt-6 rounded-3xl bg-white p-4 border-2 border-charcoal/10 shadow-sm">
            {qrPngUrl ? (
              <img
                src={qrPngUrl}
                alt={`QR code for ${settings.restaurant_name} menu`}
                className="h-56 w-56 object-contain"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center text-xs font-medium text-charcoal-soft">
                Enter a valid URL above
              </div>
            )}
          </div>

          <div className="mt-6 w-full rounded-2xl bg-forest px-5 py-3 text-white">
            <p className="font-display text-lg font-bold tracking-wide text-saffron">
              SCAN TO VIEW MENU
            </p>
            <p className="text-[11px] text-ivory/85 mt-0.5">
              Point your phone camera · No app needed
            </p>
          </div>

          <p className="mt-4 text-xs font-semibold text-charcoal-muted tabular-nums">
            Contact: {settings.phone}
          </p>
        </div>
      </div>
    </div>
  );
}
