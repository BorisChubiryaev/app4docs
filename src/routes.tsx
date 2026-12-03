import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/HomePage";
import WorkplaceCompare from "./pages/WorkplaceCompare/WorkplaceCompare";
import ComparePage from "./pages/ComparePage/ComparePage";
import HtmlToExcelConverter from "./pages/DownloadExcel/HtmlToExcelConverter";
import ImageConverter from "./pages/ImageConverter/ImageConverter";
import PdfEditor from "./pages/PdfEditor/PdfEditor";
import ChartCraft from "./pages/ChartCraft/ChartCraft";
import ExcelTableBuilder from "./pages/ExcelTableBuilder/ExcelTableBuilder";
import PdfToWord from "./pages/PdfToWord/PdfToWord";
import DocMatchGame from "./pages/DocMatch/DocMatchGame";
import OfferMerge from "./pages/OfferMerge/OfferMerge";
import PdfToPptx from "./pages/PdfToPptx/PdfToPptx";
import PptxRestyle from "./pages/PptxRestyle/PptxRestyle";
import HtmlStudio from "./pages/HtmlStudio/HtmlStudio";
import SlideGraphics from "./pages/SlideGraphics/SlideGraphics";
import SnakeGame from "./pages/SnakeGame/SnakeGame";
import ChessGame from "./pages/Chess/ChessGame";
import CheckersGame from "./pages/Checkers/CheckersGame";
import ChessLessons from "./pages/ChessLessons/ChessLessons";

const LandingBuilder = lazy(() => import("./pages/HtmlStudio/landing/LandingBuilder"));
const SharedLanding = lazy(() => import("./pages/HtmlStudio/landing/SharedLanding"));

const RootRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/WorkplaceCompare" element={<WorkplaceCompare />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/htmlToExcel" element={<HtmlToExcelConverter />} />
      <Route path="/ImageConverter" element={<ImageConverter />} />
      <Route path="/Svg2Png" element={<ImageConverter />} />
      <Route path="/PdfEditor" element={<PdfEditor />} />
      <Route path="/ExcelTableBuilder" element={<ExcelTableBuilder />} />
      <Route path="/ChartCraft" element={<ChartCraft />} />
      <Route path="/PdfToWord" element={<PdfToWord />} />
      <Route path="/DocMatchGame" element={<DocMatchGame />} />
      <Route path="/JpgToPdfPage" element={<ImageConverter />} />
      <Route path="/OfferMerge" element={<OfferMerge />} />
      <Route path="/PdfToPptx" element={<PdfToPptx />} />
      <Route path="/PptxRestyle" element={<PptxRestyle />} />
      <Route path="/HtmlStudio" element={<HtmlStudio />} />
      <Route path="/HtmlStudio/landing" element={<Suspense fallback={<p role="status">Загрузка конструктора…</p>}><LandingBuilder /></Suspense>} />
      <Route path="/landing/:payload?" element={<Suspense fallback={<p role="status">Загрузка страницы…</p>}><SharedLanding /></Suspense>} />
      <Route path="/SlideGraphics" element={<SlideGraphics />} />
      <Route path="/SnakeGame" element={<SnakeGame />} />
      <Route path="/Chess" element={<ChessGame />} />
      <Route path="/Checkers" element={<CheckersGame />} />
      <Route path="/ChessLessons" element={<ChessLessons />} />
    </Routes>
  );
};

export default RootRoutes;
