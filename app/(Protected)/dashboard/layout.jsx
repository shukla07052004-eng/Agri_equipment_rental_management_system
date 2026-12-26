
import "./dashboard.css";

export default function DashboardLayout({ children }) {
  return (
    <div className="dashboard-layout">
      <div className="dashboard-main">
        {children}
      </div>
    </div>
  );
}
