import { useState } from "react";
import "./App.css";

export default function Access() {
  const [usn, setUsn] = useState("");
  const [attendanceData, setAttendanceData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchAttendance = async () => {
    if (!usn) return alert("Please enter a USN");
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/get_attendance?usn=${usn}`);
      const data = await response.json();
      if (response.ok) {
        setAttendanceData(data);
      } else {
        alert(data.error || "No records found");
        setAttendanceData(null);
      }
    } catch (err) {
      alert("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="access-page">
      <div className="search-container">
        <h1>📊 Student Attendance Portal</h1>
        <div className="search-box">
          <input
            type="text"
            placeholder="Enter USN (e.g., 1XX20XX000)"
            value={usn}
            onChange={(e) => setUsn(e.target.value.toUpperCase())}
          />
          <button onClick={fetchAttendance} disabled={loading}>
            {loading ? "Fetching..." : "View Dashboard"}
          </button>
        </div>
      </div>

      {attendanceData && (
        <div className="dashboard-fade-in">
          <div className="stats-grid">
            <div className="stat-card">
              <span>Total Sessions</span>
              <h2>{attendanceData.total_days}</h2>
            </div>
            <div className="stat-card">
              <span>Attendance Rate</span>
              <h2>{attendanceData.percentage}%</h2>
            </div>
          </div>

          <div className="calendar-card">
            <h3>Attendance Heatmap ({attendanceData.month_name})</h3>
            <div className="heatmap-grid">
              {attendanceData.calendar.map((day, index) => (
                <div
                  key={index}
                  className={`day-box ${day.status}`}
                  title={day.date ? `${day.date}: ${day.status}` : ""}
                >
                  {day.day_num}
                </div>
              ))}
            </div>
            <div className="legend">
              <div className="legend-item"><span className="present"></span> Present</div>
              <div className="legend-item"><span className="absent"></span> Absent</div>
              <div className="legend-item"><span className="empty"></span> No Class</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}