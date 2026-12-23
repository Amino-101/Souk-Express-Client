import { Link } from "react-router-dom";
import { useI18n } from "../i18n/context";

const NotFound = () => {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <div className="text-5xl font-bold text-gray-300">404</div>
      <Link to="/" className="main-button">
        {t("nav.dashboard")}
      </Link>
    </div>
  );
};

export default NotFound;
