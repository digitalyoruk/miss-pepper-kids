/* PDF Catalog Worker – sleek catalog: concise header, 3×3 vertical product cards */
(function () {
  "use strict";
  if (typeof self !== "undefined") self.window = self;
  importScripts("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");

  var jsPDF = self.jsPDF || (self.jspdf && self.jspdf.jsPDF) || self.jspdf;
  if (!jsPDF) throw new Error("jsPDF not loaded");

  function postProgress(value) {
    self.postMessage({ type: "progress", value: Math.min(100, Math.round(value)) });
  }

  function formatPriceTRY(price) {
    var n = parseFloat(String(price));
    if (Number.isNaN(n)) return price;
    var formatted = n.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return formatted + " TL";
  }

  var FONT_REGULAR = "DM Sans";
  var FONT_BOLD = "DM Sans";
  var FONT_FILE_REGULAR = "DMSans-Regular.ttf";
  var FONT_FILE_BOLD = "DMSans-Bold.ttf";

  function fitInBox(imgW, imgH, boxW, boxH) {
    if (!imgW || !imgH) return { w: boxW, h: boxH, x: 0, y: 0 };
    var aspect = imgW / imgH;
    var fitW = aspect >= boxW / boxH ? boxW : boxH * aspect;
    var fitH = aspect >= boxW / boxH ? boxW / aspect : boxH;
    return {
      w: fitW,
      h: fitH,
      x: (boxW - fitW) / 2,
      y: (boxH - fitH) / 2,
    };
  }

  function drawHeader(doc, opts) {
    var pageW = opts.pageW;
    var pageH = opts.pageH;
    var margin = opts.margin;
    var headerH = opts.headerH;
    var logoData = opts.logoData;
    var logoDisplay = opts.logoDisplay;
    var categoryName = opts.categoryName;
    var useCustomFont = opts.useCustomFont;
    var pageBgRgb = opts.pageBgRgb || { r: 255, g: 255, b: 255 };

    doc.setFillColor(pageBgRgb.r, pageBgRgb.g, pageBgRgb.b);
    doc.rect(0, 0, pageW, pageH, "F");
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, headerH, "F");
    doc.setDrawColor(238, 238, 242);
    doc.setLineWidth(0.4);
    doc.line(0, headerH, pageW, headerH);

    if (logoData && logoDisplay) {
      var logoFormat = logoData.indexOf("png") !== -1 ? "PNG" : "JPEG";
      var logoSlotH = 16;
      var logoX = margin + logoDisplay.x;
      var logoY = (headerH - logoSlotH) / 2 + logoDisplay.y;
      doc.addImage(logoData, logoFormat, logoX, logoY, logoDisplay.w, logoDisplay.h);
    }

    if (useCustomFont) doc.setFont(FONT_BOLD, "bold");
    else doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(30, 30, 40);
    var textX = pageW - margin;
    doc.text(categoryName, textX, headerH / 2 + 1, { align: "right" });
  }

  function hexToRgb(hex) {
    var m = String(hex).replace(/^#/, "").match(/^([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})$/i);
    if (!m) return { r: 255, g: 255, b: 255 };
    return {
      r: parseInt(m[1], 16),
      g: parseInt(m[2], 16),
      b: parseInt(m[3], 16),
    };
  }

  self.onmessage = async function (e) {
    var data = e.data || {};
    var products = data.products || [];
    var categoryName = String(data.categoryName || "Tüm Ürünler").normalize("NFC");
    var logoUrl = data.logoUrl || "";
    var logoAspect = typeof data.logoAspect === "number" ? data.logoAspect : null;
    var fontBase64 = data.fontBase64 || "";
    var fontBase64Bold = data.fontBase64Bold || "";
    var showPrices = data.showPrices !== false;
    var pageBgHex = typeof data.pageBackgroundColor === "string" && data.pageBackgroundColor.trim() ? data.pageBackgroundColor.trim() : "#ffffff";
    var pageBgRgb = hexToRgb(pageBgHex);

    try {
      postProgress(0);
      var doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      var pageW = doc.internal.pageSize.getWidth();
      var pageH = doc.internal.pageSize.getHeight();
      var margin = 14;
      var headerH = 21;
      var useCustomFont = !!fontBase64;

      if (fontBase64) {
        try {
          doc.addFileToVFS(FONT_FILE_REGULAR, fontBase64);
          doc.addFont(FONT_FILE_REGULAR, FONT_REGULAR, "normal");
          doc.setFont(FONT_REGULAR, "normal");
        } catch (err) {}
      }
      if (fontBase64Bold) {
        try {
          doc.addFileToVFS(FONT_FILE_BOLD, fontBase64Bold);
          doc.addFont(FONT_FILE_BOLD, FONT_BOLD, "bold");
        } catch (err) {}
      }

      var logoData = null;
      var logoDisplay = null;
      if (logoUrl) {
        try {
          var logoRes = await fetch(logoUrl);
          var logoBlob = await logoRes.blob();
          var logoBase64 = await new Promise(function (resolve, reject) {
            var r = new FileReader();
            r.onload = function () {
              var result = r.result;
              resolve(typeof result === "string" ? result : null);
            };
            r.onerror = reject;
            r.readAsDataURL(logoBlob);
          });
          if (logoBase64) logoData = logoBase64;
          var logoBmp = await createImageBitmap(logoBlob);
          var lw = logoBmp.width;
          var lh = logoBmp.height;
          logoBmp.close();
          var logoFit = fitInBox(lw, lh, 24, 16);
          logoDisplay = { w: logoFit.w, h: logoFit.h, x: logoFit.x, y: logoFit.y };
        } catch (err) {
          if (logoData) logoDisplay = { w: 16, h: 16, x: 0, y: 0 };
        }
      }

      postProgress(3);

      var productsPerPage = 9;
      var cols = 3;
      var gap = 3;
      var contentTop = headerH + 10;
      var cardW = (pageW - margin * 2 - gap * (cols - 1)) / cols;
      var imgSize = cardW;
      var textBlockH = 20;
      var cardH = imgSize + textBlockH;
      var rowH = cardH + gap;

      function drawPageHeader() {
        drawHeader(doc, {
          pageW: pageW,
          pageH: pageH,
          margin: margin,
          headerH: headerH,
          logoData: logoData,
          logoDisplay: logoDisplay,
          categoryName: categoryName,
          useCustomFont: useCustomFont,
          pageBgRgb: pageBgRgb,
        });
      }

      for (var i = 0; i < products.length; i++) {
        var idx = i % productsPerPage;
        if (idx === 0) {
          if (i > 0) {
            doc.addPage();
            drawPageHeader();
          } else {
            drawPageHeader();
          }
        }

        var col = idx % cols;
        var row = Math.floor(idx / cols);
        var cardX = margin + col * (cardW + gap);
        var cardY = contentTop + row * rowH;
        var product = products[i];

        var imgX = cardX;
        var imgY = cardY;
        var radius = 2;
        var borderMm = 0.35;
        doc.setFillColor(255, 255, 255);
        if (doc.roundedRect) {
          doc.roundedRect(imgX, imgY, imgSize, imgSize, radius, radius, "F");
          doc.setDrawColor(218, 218, 230);
          doc.setLineWidth(borderMm);
          doc.roundedRect(imgX, imgY, imgSize, imgSize, radius, radius, "S");
        } else {
          doc.rect(imgX, imgY, imgSize, imgSize, "F");
          doc.setDrawColor(218, 218, 230);
          doc.setLineWidth(borderMm);
          doc.rect(imgX, imgY, imgSize, imgSize, "S");
        }

        var hasImage = product.image && String(product.image).trim();
        var imageDrawn = false;
        if (hasImage) {
          try {
            var imgRes = await fetch(product.image);
            var imgBlob = await imgRes.blob();
            var imgBase64 = await new Promise(function (resolve, reject) {
              var r = new FileReader();
              r.onload = function () {
                var res = r.result;
                resolve(typeof res === "string" ? res : null);
              };
              r.onerror = reject;
              r.readAsDataURL(imgBlob);
            });
            if (imgBase64) {
              var drawX = imgX;
              var drawY = imgY;
              var drawW = imgSize;
              var drawH = imgSize;
              try {
                var imgBmp = await createImageBitmap(imgBlob);
                var iw = imgBmp.width;
                var ih = imgBmp.height;
                imgBmp.close();
                if (iw && ih) {
                  var innerPadding = 1;
                  var fit = fitInBox(iw, ih, imgSize - innerPadding * 2, imgSize - innerPadding * 2);
                  drawX = imgX + fit.x + innerPadding;
                  drawY = imgY + fit.y + innerPadding;
                  drawW = fit.w;
                  drawH = fit.h;
                }
              } catch (err) {}
              var imgFmt = imgBase64.indexOf("png") !== -1 ? "PNG" : "JPEG";
              doc.addImage(imgBase64, imgFmt, drawX, drawY, drawW, drawH);
              imageDrawn = true;
            }
          } catch (err) {}
        }
        if (!imageDrawn) {
          if (useCustomFont) doc.setFont(FONT_REGULAR, "normal");
          else doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(200, 200, 210);
          doc.text("—", imgX + imgSize / 2, imgY + imgSize / 2 + 1, { align: "center" });
          doc.setTextColor(0, 0, 0);
        }

        var imageToTextGap = 8;
        var textY = imgY + imgSize + imageToTextGap;
        if (showPrices) {
          if (useCustomFont) doc.setFont(FONT_BOLD, "bold");
          else doc.setFont("helvetica", "bold");
          doc.setFontSize(13);
          doc.setTextColor(25, 25, 35);
          doc.text(formatPriceTRY(product.price), cardX, textY, {
            maxWidth: cardW,
          });
          textY += 7;
        }
        if (useCustomFont) doc.setFont(FONT_REGULAR, "normal");
        else doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(80, 80, 95);
        var nameLines = doc.splitTextToSize(product.name || "—", cardW);
        doc.text(nameLines.slice(0, 2), cardX, textY, { maxWidth: cardW });

        postProgress(5 + (92 * (i + 1)) / products.length);
      }

      postProgress(98);
      var blob = doc.output("blob");
      postProgress(100);
      self.postMessage({ type: "done", blob: blob });
    } catch (err) {
      self.postMessage({ type: "error", error: (err && err.message) || String(err) });
    }
  };
})();
