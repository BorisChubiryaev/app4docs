import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { LandingFrame } from "./LandingPage";
import { decodeLanding } from "./share";
import "./builder.css";

export default function SharedLanding() {
  const { payload } = useParams();
  const doc = useMemo(() => {
    try { return decodeLanding(payload || ""); } catch { return null; }
  }, [payload]);
  useEffect(() => {
    const previous = document.title;
    document.title = doc?.name || "Лендинг недоступен";
    return () => { document.title = previous; };
  }, [doc]);
  if (!doc) return <main className="lb-invalid ds-card"><h1>Не удалось открыть лендинг</h1>
    <p>Проверьте, что ссылка скопирована целиком, или запросите её у автора ещё раз.</p><Link to="/">На главную Convertix</Link></main>;
  return <LandingFrame doc={doc} />;
}
