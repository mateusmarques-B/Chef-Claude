import React, { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";

const PDF_SCRIPTS = [
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
];

function loadScripts(urls) {
  urls.forEach((url) => {
    if (!document.querySelector(`script[src="${url}"]`)) {
      const script = document.createElement("script");
      script.src = url;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

export default function ClaudeRecipe({ recipe }) {
  const recipeRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadScripts(PDF_SCRIPTS);
  }, []);

  if (!recipe || typeof recipe !== "object" || !recipe.name) {
    return (
      <section className="suggested-recipe-container" aria-live="polite">
        <h2>Chef Claude recomenda:</h2>
        <p>Aguardando receita...</p>
      </section>
    );
  }

  const markdownContent = [
    `## ${recipe.name}`,
    recipe.description || "Uma receita deliciosa gerada pelo Chef Claude.",
    "### Ingredientes",
    (recipe.ingredients ?? [])
      .map(
        (ing) =>
          `- ${ing.item}: ${[ing.quantity, ing.unit].filter(Boolean).join(" ")}`,
      )
      .join("\n"),
    "### Modo de preparo",
    (recipe.instructions ?? [])
      .map((instr, i) => `${i + 1}. ${instr}`)
      .join("\n"),
  ].join("\n\n");

  const handleExportPDF = async () => {
    if (!window.html2canvas || !window.jspdf || !recipeRef.current) {
      console.error("Bibliotecas jsPDF ou html2canvas ainda não carregaram.");
      return;
    }

    setExporting(true);
    try {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const canvas = await window.html2canvas(recipeRef.current, {
        scale: 2,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;
      let heightLeft = imgHeight - pdfHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`receita-${recipe.name.replace(/\s/g, "_").toLowerCase()}.pdf`);
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="suggested-recipe-wrapper">
      <div
        ref={recipeRef}
        className="suggested-recipe-container p-6 bg-white shadow-xl rounded-lg mb-4"
        aria-live="polite"
      >
        <h2 className="text-2xl font-bold mb-4 text-indigo-700">
          Chef Claude recomenda:
        </h2>
        <Markdown>{markdownContent}</Markdown>
      </div>

      <button
        onClick={handleExportPDF}
        disabled={exporting}
        className="border-none rounded-md bg-[#d17557] shadow-sm text-[#fafaf8] px-[17px] py-[9px] font-[Inter] text-xs cursor-pointer disabled:opacity-60"
      >
        {exporting ? "Gerando PDF..." : "Exportar para PDF"}
      </button>
      <p className="text-[#6b7280] text-xs leading-5">
        Pode levar até 1 minuto na primeira vez
      </p>
    </section>
  );
}
