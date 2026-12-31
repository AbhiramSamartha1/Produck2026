import { Link } from "react-router-dom";
import AppIcon from "./AppIcon";

export default function WorkspaceFooter() {
  return (
    <footer className="pl-workspace-footer">
      <div className="pl-footer-inner">
        <Link className="pl-footer-brand" to="/"><AppIcon name="shield" size={22} /> Proofline</Link>
        <div className="pl-footer-links">
          <Link to="/backend-status"><AppIcon name="database" size={16} /> System status</Link>
          <a href="https://github.com/Manu577228/Produck2026" target="_blank" rel="noreferrer">GitHub <AppIcon name="external" size={15} /></a>
          <a href="https://getillustrations.com/" target="_blank" rel="noreferrer">Illustrations <AppIcon name="external" size={15} /></a>
        </div>
      </div>
    </footer>
  );
}
