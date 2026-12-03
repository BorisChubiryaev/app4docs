# Convertix / app4docs

## Начало работы

Convertix — статический набор офисных инструментов на React 19, TypeScript, Vite 7 и React Router. Он сравнивает, конвертирует и редактирует офисные документы, изображения и HTML. Обработка пользовательских файлов идёт в браузере. Qlik Sense раздаёт статический мэшап, у приложения нет API и базы данных.

Для задачи открой нужную строку в карте ниже, затем точку входа инструмента и связанный модуль обработки. [TOOLS.md](TOOLS.md) описывает возможности для пользователей, [README.md](README.md) содержит подробности работы движков и выкладки. Сверяй детали с кодом текущей ветки. Для обычной задачи достаточно поиска в `src/`: `public/ocr/`, `public/aibg/`, `public/pdf2pptx/` и `dist-utils/` содержат крупные артефакты. Для движков начинай с манифеста, загрузчика или скрипта подготовки.

## Вход в приложение

- `index.html` → `src/index.tsx` → `src/routes.tsx`. Используется `HashRouter`, например `index.html#/PdfEditor`. Регистр и старые адреса важны для прямых ссылок.
- Каталог инструментов находится в `src/pages/HomePage.tsx`, меню игр — в `src/components/GamesMenu.tsx`. При добавлении инструмента проверь регистрацию маршрута и его карточку.
- Общие оболочка и подсказки — `src/components/PageShell.tsx` и `src/components/InstructionsModal.tsx`. Тема и стили — `src/hooks/useTheme.ts`, `src/styles/` и CSS рядом с каждой страницей.

## Карта инструментов

Путь страницы начинается от `src/`. Пути к логике даны от каталога страницы, общие модули указаны с префиксом `src/`.

| Маршрут после `#` | Страница | Куда идти за логикой |
| --- | --- | --- |
| `/compare` | `pages/ComparePage/` | `excel/diff.ts` для XLSX, `wordCompare.ts` для DOCX, `pdfCompare.ts` для PDF. Разметка таблиц PDF использует общий код из `src/pages/PdfToWord/tableDetect.ts`. |
| `/WorkplaceCompare` | `pages/WorkplaceCompare/` | Сопоставление рабочих мест находится в `WorkplaceCompare.tsx`. Этот экран и `/compare` используют `src/utils/parseExcelInWorker.ts` → `src/workers/sheetParseWorker.ts`. |
| `/ExcelTableBuilder` | `pages/ExcelTableBuilder/` | Группировка и работа с ExcelJS сосредоточены в `ExcelTableBuilder.tsx`. |
| `/htmlToExcel` | `pages/DownloadExcel/HtmlToExcelConverter.tsx` | Начинай с компонента конвертера HTML и JSON-таблиц. |
| `/ChartCraft` | `pages/ChartCraft/` | `utils/dataParser.ts` → `utils/chartData.ts`. Настройки и отрисовка в `components/`, выгрузка в `utils/exportUtils.ts`. |
| `/PdfEditor` | `pages/PdfEditor/` | `components/PageAnnotator.tsx` и `components/PageView.tsx` для работы со страницей, `core/build.ts` для сборки результата, `compressImages.ts` для сжатия. |
| `/PdfToWord` | `pages/PdfToWord/` | PDF → DOCX через `engine/index.ts`, извлечение и раскладка в `engine/extract.ts` и `engine/layout.ts`, генерация в `engine/docx.ts`. DOCX → PDF через `word2pdf/index.ts`. |
| `/PdfToPptx` | `pages/PdfToPptx/` | `PdfToPptx.tsx` → `pdf2pptx.worker.ts` → Python-движок в Pyodide. `engineAssets.ts` загружает и проверяет файлы движка. |
| `/PptxRestyle` | `pages/PptxRestyle/` | `engine/template.ts` анализирует шаблон, `engine/restyle.ts` меняет оформление, `engine/build.ts` собирает PPTX. |
| `/SlideGraphics` | `pages/SlideGraphics/` | `templates/` для графики, `presentation/` для редактирования слайдов, `core/presentation.ts` и `core/export.ts` для работы с презентацией и экспорта. |
| `/ImageConverter`, `/Svg2Png`, `/JpgToPdfPage` | `pages/ImageConverter/` | Декодирование и экспорт в `core/`, окно удаления фона в `components/BackgroundRemover.tsx`, алгоритмы и поток в `src/utils/bgRemoval/`. |
| `/OfferMerge` | `pages/OfferMerge/` | `engine/pipeline.ts` связывает разбор инструкций, упорядочивание операций и сборку DOCX. Точечные правки — `engine/apply.ts`, объединённый документ — `engine/combined.ts`. |
| `/HtmlStudio` | `pages/HtmlStudio/` | `core/doc.ts` для HTML, `core/data.ts` для данных в скриптах, `core/pdf.ts` для экспорта. Визуальный режим использует iframe в песочнице. |
| `/Chess`, `/Checkers`, `/ChessLessons`, `/SnakeGame`, `/DocMatchGame` | `pages/Chess/`, `pages/Checkers/`, `pages/ChessLessons/`, `pages/SnakeGame/`, `pages/DocMatch/` | Правила и поиск хода для шахмат и шашек — `src/games/chess/` и `src/games/checkers/`, запуск — `src/games/engineRunner.ts`. |

## Движки и выкладка

- `src/utils/pdfWorker.ts` задаёт общий URL потока PDF.js. Рендеринг PDF и запись PDF используют разные библиотеки. PDF.js читает и рисует страницы, pdf-lib работает с выходным документом в PDF Studio.
- OCR для PDF Studio и PDF → DOCX использует `src/pages/PdfToWord/engine/ocr.ts` → `src/utils/chunkedAssets.ts` → `public/ocr/`. Удаление фона использует `src/utils/bgRemoval/aiAssets.ts` и `public/aibg/`. PDF → PPTX использует свой загрузчик и `public/pdf2pptx/`. При ошибках загрузки сверяй запрошенный адрес и HTTP-статус, запись в `manifest.json`, состав `dist/` и содержимое опубликованного мэшапа. Подготовка движков описана в `scripts/vendor-ocr.mjs`, `scripts/vendor-aibg.mjs` и `scripts/vendor-pdf2pptx.mjs`.
- `vite.config.ts` задаёт `base: './'` для размещения под префиксом Qlik и встраивает WOFF2 в CSS. При правке ресурсов проверяй относительные URL, загрузку worker/WASM и действующую политику CSP на целевом хосте.
- `npm run build` создаёт `dist/`. `node dist-utils/index.cjs` упаковывает его в `unit-app-light.zip` для импорта в QMC. В `main` упаковщик уже отслеживается Git.

## Проверка изменений

| Команда | Назначение |
| --- | --- |
| `npm install` и `npm run dev` | Установить зависимости и запустить Vite. Для другого порта задай `PORT`. |
| `npm run lint` | Проверить ESLint. |
| `npx tsc -b` | Проверить типы отдельной командой. Vite собирает проект без этой проверки. |
| `npm run build` и `npm run preview` | Проверить и открыть готовую сборку. |

Для изменения конвертера открой его напрямую, загрузи файл нужного типа и проверь скачанный результат в целевом приложении. Для OfferMerge есть работающий с реальными DOCX стенд `scripts/offer-check.ts` с командой запуска в заголовке файла. При добавлении маршрута или переносе модуля обнови соответствующую строку в этой карте.
