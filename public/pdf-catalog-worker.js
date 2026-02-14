/* PDF Catalog Worker – modern catalog layout with logo and product list */
(function () {
  "use strict";
  if (typeof self !== "undefined") self.window = self;
  importScripts("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");

  var jsPDF = self.jsPDF || (self.jspdf && self.jspdf.jsPDF) || self.jspdf;
  if (!jsPDF) throw new Error("jsPDF not loaded");

  function postProgress(value) {
    self.postMessage({ type: "progress", value: Math.min(100, Math.round(value)) });
  }

  function formatPrice(price) {
    var n = parseFloat(String(price));
    if (Number.isNaN(n)) return price;
    return n.toLocaleString("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2 });
  }

  var FONT_NAME = "DMSans";
  var FONT_DISPLAY_NAME = "DM Sans";
  var FONT_FILE = "DMSans-Regular.ttf";

  self.onmessage = async function (e) {
    var data = e.data || {};
    var products = data.products || [];
    var categoryName = String(data.categoryName || "Tüm Ürünler").normalize("NFC");
    var logoUrl = data.logoUrl || "";
    var fontBase64 = data.fontBase64 || "";

    try {
      postProgress(0);
      var doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      if (fontBase64) {
        try {
          doc.addFileToVFS(FONT_FILE, fontBase64);
          doc.addFont(FONT_FILE, FONT_DISPLAY_NAME, "normal");
          doc.setFont(FONT_DISPLAY_NAME, "normal");
        } catch (fontErr) {}
      }
      var useCustomFont = !!fontBase64;

      var pageW = doc.internal.pageSize.getWidth();
      var pageH = doc.internal.pageSize.getHeight();
      var margin = 18;
      var contentW = pageW - margin * 2;
      var y = margin;

      // Load logo as base64 for embedding
      var logoData = null;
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
        } catch (err) {}
      }

      postProgress(2);

      // Modern header: dark bar with logo + category name
      doc.setFillColor(25, 25, 35);
      doc.rect(0, 0, pageW, 42, "F");
      doc.setTextColor(255, 255, 255);
      var headerY = 42;
      var logoInHeaderW = 0;
      if (logoData) {
        var lw = 36;
        var lh = Math.min(24, (lw * 3) / 4);
        var logoFormat = logoData.indexOf("png") !== -1 ? "PNG" : "JPEG";
        doc.addImage(logoData, logoFormat, margin, (headerY - lh) / 2, lw, lh);
        logoInHeaderW = lw + 10;
      }
      if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal");
      else doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text(categoryName, margin + logoInHeaderW, 26);
      if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal");
      else doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Ürün Kataloğu", margin + logoInHeaderW, 34);
      doc.setTextColor(0, 0, 0);
      y = 52;

      postProgress(5);

      var productsPerPage = 8;
      var cardH = 38;
      var gap = 6;
      var imgSize = 28;
      var col1 = margin;
      var col2 = margin + contentW / 2 + gap / 2;
      var colW = contentW / 2 - gap / 2;

      for (var i = 0; i < products.length; i++) {
        var row = i % productsPerPage;
        if (row === 0 && i > 0) {
          doc.addPage();
          y = margin;
        }
        var col = (i % 2) === 0 ? col1 : col2;
        var rowY = y + Math.floor(row / 2) * (cardH + gap);
        var cardX = col;
        var cardY = rowY;

        doc.setDrawColor(230, 230, 235);
        doc.setLineWidth(0.3);
        doc.setFillColor(248, 248, 252);
        doc.rect(cardX, cardY, colW, cardH, "FD");

        var imgX = cardX + 4;
        var imgY = cardY + (cardH - imgSize) / 2;
        var product = products[i];
        var hasImage = product.image && String(product.image).trim();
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
              var imgFmt = imgBase64.indexOf("png") !== -1 ? "PNG" : "JPEG";
              doc.addImage(imgBase64, imgFmt, imgX, imgY, imgSize, imgSize);
            }
          } catch (err) {
            doc.setFillColor(240, 240, 245);
            doc.rect(imgX, imgY, imgSize, imgSize, "F");
            doc.setFontSize(8);
            if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal"); else doc.setFont("helvetica", "normal");
            doc.setTextColor(160, 160, 170);
            doc.text("Resim yok", imgX + imgSize / 2 - 5, imgY + imgSize / 2 + 1);
            doc.setTextColor(0, 0, 0);
          }
        } else {
          doc.setFillColor(240, 240, 245);
          doc.rect(imgX, imgY, imgSize, imgSize, "F");
          doc.setFontSize(8);
          if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal"); else doc.setFont("helvetica", "normal");
          doc.setTextColor(160, 160, 170);
          doc.text("Resim yok", imgX + imgSize / 2 - 5, imgY + imgSize / 2 + 1);
          doc.setTextColor(0, 0, 0);
        }

        var textX = imgX + imgSize + 5;
        var textW = colW - (textX - cardX) - 4;
        if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal"); else doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 40);
        var nameLines = doc.splitTextToSize(product.name || "—", textW);
        var nameH = Math.min(2, nameLines.length) * 4;
        doc.text(nameLines.slice(0, 2), textX, cardY + 8);
        if (useCustomFont) doc.setFont(FONT_DISPLAY_NAME, "normal"); else doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(80, 70, 180);
        doc.text(formatPrice(product.price), textX, cardY + cardH - 6);
        doc.setTextColor(0, 0, 0);

        postProgress(5 + (95 * (i + 1)) / products.length);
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
