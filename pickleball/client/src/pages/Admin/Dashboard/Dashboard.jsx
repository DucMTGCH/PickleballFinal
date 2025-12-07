import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCrown, FaStar } from "react-icons/fa";

import getServicePackageStats from "~/services/Admin/getServicePackageStats";
import "./Dashboard.scss";

const PACKAGE_LABEL = {
  basic: {
    title: "Basic Package",
    icon: <FaStar size={28} />,
    accent: "basic",
  },
  premium: {
    title: "Premium Package",
    icon: <FaCrown size={28} />,
    accent: "premium",
  },
};

function AdminDashboard() {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await getServicePackageStats();
        if (res.EC === 1) {
          setStats(res.DT || []);
        } else {
          toast.error(res.EM || "Unable to load service package statistics.");
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load service package stats:", error);
        toast.error("Failed to load service package statistics.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const aggregate = useMemo(() => {
    if (!stats.length) {
      return { activeOwners: 0, totalRegistrations: 0 };
    }
    return stats.reduce(
      (acc, pkg) => ({
        activeOwners:
          acc.activeOwners + (pkg.current_owner_count ?? pkg.active_subscriptions ?? 0),
        totalRegistrations:
          acc.totalRegistrations + (pkg.total_subscriptions || 0),
      }),
      { activeOwners: 0, totalRegistrations: 0 }
    );
  }, [stats]);

  return (
    <div className="admin-dashboard">
      <header className="dashboard-header">
        <div>
          <h2>Service Package Overview</h2>
          <p>Monitor how many owners are on each subscription.</p>
        </div>
        <div className="summary-pill">
          <span className="label">Active owners</span>
          <strong>{aggregate.activeOwners}</strong>
          <span className="divider" />
          <span className="label">Total registrations</span>
          <strong>{aggregate.totalRegistrations}</strong>
        </div>
      </header>

      <section className="stats-grid">
        {loading
          ? [1, 2].map((skeleton) => (
              <div className="stat-card skeleton" key={skeleton}>
                <div className="skeleton-bar" />
                <div className="skeleton-bar short" />
                <div className="skeleton-row">
                  <div className="skeleton-dot" />
                  <div className="skeleton-bar tiny" />
                </div>
              </div>
            ))
          : stats.map((pkg) => {
              const meta = PACKAGE_LABEL[pkg.package_name] || {
                title: pkg.package_name,
                icon: null,
                accent: "basic",
              };

              return (
                <div
                  className={`stat-card ${meta.accent}`}
                  key={pkg.package_id || pkg.package_name}
                >
                  <div className="stat-card__header">
                    <div className="icon">{meta.icon}</div>
                    <div>
                      <p className="package-name">{meta.title}</p>
                      <span className="price">
                        {pkg.price?.toLocaleString("vi-VN")} đ / month
                      </span>
                    </div>
                  </div>
                  <div className="stat-card__body">
                    <h3>{pkg.active_subscriptions}</h3>
                    <p>Active owner accounts</p>
                    <div className="metrics">
                      <div>
                        <span>Current owners</span>
                        <strong>{pkg.current_owner_count}</strong>
                      </div>
                      <div>
                        <span>Total registered</span>
                        <strong>{pkg.total_subscriptions}</strong>
                      </div>
                      <div>
                        <span>Expired</span>
                        <strong>{pkg.expired_subscriptions}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
      </section>
    </div>
  );
}

export default AdminDashboard;

