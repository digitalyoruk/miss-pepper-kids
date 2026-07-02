"use client";

import { useCallback, useMemo, useState } from "react";
import {
  scanProductImages,
  optimizeProductImage,
  type ImageScanItem,
  type ImageScanResult,
} from "@/lib/actions/image-optimizer";
import { IMAGE_OPTIMIZE_QUEUE_LIMIT } from "@/lib/image-optimize-shared";
import { OptimizedImage } from "@/components/optimized-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertCircle,
  CheckCircle2,
  HardDriveDownload,
  ImageIcon,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/image-optimize-shared";
import { playOptimizationCompleteSound } from "@/lib/play-complete-sound";

type OptimizeProgress = {
  total: number;
  done: number;
  savedBytes: number;
  currentName: string;
  successes: number;
  skipped: number;
  failures: { name: string; error: string }[];
};

export function ImageOptimizerContent() {
  const [scanning, setScanning] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [scanResult, setScanResult] = useState<ImageScanResult | null>(null);
  const [progress, setProgress] = useState<OptimizeProgress | null>(null);
  const [optimizeModalOpen, setOptimizeModalOpen] = useState(false);

  const items = scanResult?.needsOptimization ?? [];

  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      const result = await scanProductImages();
      setScanResult(result);
      if (result.remainingCount === 0) {
        toast.success("Tüm ürün görselleri optimize klasöründe.");
      } else if (result.needsOptimization.length === 0) {
        toast.info(
          `Kuyrukta ${result.remainingCount} görsel var; bu turda en fazla ${IMAGE_OPTIMIZE_QUEUE_LIMIT} listelenir.`
        );
      } else {
        toast.success(
          `Bu turda ${result.needsOptimization.length} görsel optimize edilebilir (${result.remainingCount} toplam bekleyen).`
        );
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Tarama başarısız.");
    } finally {
      setScanning(false);
    }
  }, []);

  const runOptimization = useCallback(async () => {
    if (items.length === 0) return;

    setOptimizing(true);
    setOptimizeModalOpen(true);
    setProgress({
      total: items.length,
      done: 0,
      savedBytes: 0,
      currentName: items[0]?.productName ?? "",
      successes: 0,
      skipped: 0,
      failures: [],
    });

    let savedBytes = 0;
    let successes = 0;
    let skipped = 0;
    const failures: { name: string; error: string }[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      setProgress((p) =>
        p ? { ...p, currentName: item.productName, done: i } : p
      );

      try {
        const result = await optimizeProductImage(item.productId);
        if (result.success) {
          if ("skipped" in result && result.skipped) {
            skipped += 1;
          } else if (!("skipped" in result)) {
            successes += 1;
            savedBytes += result.savedBytes;
          }
        } else {
          failures.push({ name: result.productName, error: result.error });
        }
      } catch (e) {
        failures.push({
          name: item.productName,
          error: e instanceof Error ? e.message : "Bilinmeyen hata",
        });
      }

      setProgress({
        total: items.length,
        done: i + 1,
        savedBytes,
        currentName: item.productName,
        successes,
        skipped,
        failures: [...failures],
      });
    }

    setOptimizing(false);
    playOptimizationCompleteSound();
    toast.success(
      `Tamamlandı: ${successes} optimize, ${skipped} atlandı, ${failures.length} hata.`
    );

    try {
      const refreshed = await scanProductImages();
      setScanResult(refreshed);
    } catch {
      // keep previous scan list
    }
  }, [items]);

  const optimizePercent = useMemo(() => {
    if (!progress || progress.total === 0) return 0;
    return Math.round((progress.done / progress.total) * 100);
  }, [progress]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Resim Optimizasyonu</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            URL&apos;si <code className="text-xs">products/optimized/</code>{" "}
            içermeyen görseller optimize edilmemiş sayılır. Her seferinde en fazla{" "}
            {IMAGE_OPTIMIZE_QUEUE_LIMIT} ürün listelenir. Optimize edilenler alt
            klasöre kaydedilir; orijinaller <code className="text-xs">products/</code>{" "}
            altında yedek olarak kalır.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            onClick={handleScan}
            disabled={scanning || optimizing}
            variant="outline"
          >
            {scanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Tara
          </Button>
          <Button
            onClick={runOptimization}
            disabled={optimizing || scanning || items.length === 0}
          >
            {optimizing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Optimize et ({items.length})
          </Button>
        </div>
      </div>

      {scanResult && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Toplam görselli ürün</p>
              <p className="text-2xl font-bold tabular-nums">
                {scanResult.totalWithImages}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Optimize klasöründe</p>
              <p className="text-2xl font-bold tabular-nums text-green-600">
                {scanResult.alreadyOptimizedCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Bekleyen (toplam)</p>
              <p className="text-2xl font-bold tabular-nums text-amber-600">
                {scanResult.remainingCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Bu turda işlenecek</p>
              <p className="text-2xl font-bold tabular-nums">
                {scanResult.needsOptimization.length}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Limit: {scanResult.queueLimit} / tur
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {!scanResult && !scanning && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-3">
            <ImageIcon className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">
              Başlamak için &ldquo;Tara&rdquo; butonuna basın.
            </p>
          </CardContent>
        </Card>
      )}

      {scanResult && items.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
                  <tr className="border-b border-border">
                    <th className="p-3 font-medium w-16">Görsel</th>
                    <th className="p-3 font-medium">Ürün</th>
                    <th className="p-3 font-medium">Format</th>
                    <th className="p-3 font-medium">Konum</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item: ImageScanItem) => (
                    <tr
                      key={item.productId}
                      className="border-b border-border last:border-0"
                    >
                      <td className="p-3">
                        <div className="relative h-12 w-12 rounded overflow-hidden bg-muted">
                          <OptimizedImage
                            imageUrl={item.imageUrl}
                            preset="thumb"
                            alt=""
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      </td>
                      <td className="p-3 font-medium max-w-[240px] truncate">
                        {item.productName}
                      </td>
                      <td className="p-3 uppercase text-muted-foreground">
                        {item.format}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">
                        Orijinal (yedek)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {scanResult && items.length === 0 && scanResult.remainingCount === 0 && (
        <Card>
          <CardContent className="flex items-center gap-3 py-8 justify-center text-green-700">
            <CheckCircle2 className="h-5 w-5" />
            <span>Tüm görseller optimize klasöründe.</span>
          </CardContent>
        </Card>
      )}

      {scanResult && items.length === 0 && scanResult.remainingCount > 0 && (
        <Card>
          <CardContent className="flex items-center gap-3 py-8 justify-center text-muted-foreground">
            <CheckCircle2 className="h-5 w-5" />
            <span>
              Bu turda listelenecek görsel yok; tekrar &ldquo;Tara&rdquo; ile
              kontrol edin.
            </span>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={optimizeModalOpen}
        onOpenChange={(open) => !optimizing && setOptimizeModalOpen(open)}
      >
        <DialogContent showClose={!optimizing} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {optimizing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <HardDriveDownload className="h-5 w-5" />
              )}
              Görsel optimizasyonu
            </DialogTitle>
            <DialogDescription>
              {optimizing
                ? "Orijinal dosya korunur; optimize sürüm products/optimized/ altına kaydedilir."
                : "İşlem tamamlandı."}
            </DialogDescription>
          </DialogHeader>

          {progress && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">İlerleme</span>
                  <span className="font-medium tabular-nums">
                    {progress.done} / {progress.total} ({optimizePercent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${optimizePercent}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm space-y-1">
                <p className="truncate">
                  <span className="text-muted-foreground">Şu an: </span>
                  <span className="font-medium">{progress.currentName}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">Kazanılan: </span>
                  <span className="font-medium text-green-700 tabular-nums">
                    {formatBytes(progress.savedBytes)}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  {progress.successes} optimize · {progress.skipped} atlandı ·{" "}
                  {progress.failures.length} hata
                </p>
              </div>

              {progress.failures.length > 0 && (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs space-y-2">
                  <p className="font-medium text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Hatalar (tekrar denenebilir)
                  </p>
                  {progress.failures.map((f, i) => (
                    <p key={i}>
                      <span className="font-medium">{f.name}:</span> {f.error}
                    </p>
                  ))}
                </div>
              )}

              {!optimizing && (
                <Button className="w-full" onClick={() => setOptimizeModalOpen(false)}>
                  Kapat
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
