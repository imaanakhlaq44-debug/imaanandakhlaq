import { html, raw } from 'hono/html'
import activitiesData from '../data/activities.json'
import { firebaseConfigJS } from '../lib/firebaseConfig'
import { clubHelpersJS } from '../lib/clubData'
import { valueEconomyHelpersJS } from '../lib/valueEconomy'
import { emulatorConnectJS } from '../lib/devEmulators'

export const TeacherDashboard = () => html`
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800&display=swap');

  :root {
    --teacher-blue: #243d6b;
    --teacher-blue-deep: #1d3156;
    --teacher-pink: #cf296d;
    --teacher-orange: #ea8300;
    --teacher-tan: #cb955d;
    --teacher-ink: #1b2942;
    --teacher-muted: #6f7f96;
    --teacher-line: #dce6f1;
    --teacher-surface: #eef4fb;
    --teacher-soft-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
  }

  * {
    box-sizing: border-box;
  }

  .teacher-page {
    min-height: 100vh;
    margin: 0;
    background:
      radial-gradient(circle at top left, rgba(207,41,109,0.22), transparent 26%),
      radial-gradient(circle at bottom right, rgba(234,131,0,0.16), transparent 24%),
      linear-gradient(135deg, #0c1730 0%, #1d3156 100%);
    font-family: 'Nunito', sans-serif;
    color: var(--teacher-ink);
  }

  .dashboard-shell {
    min-height: 100vh;
    width: 100%;
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    background: linear-gradient(180deg, #dfe9f7 0%, #eef4fb 100%);
  }

  .sidebar-panel {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    padding: 0.9rem 0.75rem;
    background: linear-gradient(180deg, var(--teacher-blue) 0%, var(--teacher-blue-deep) 100%);
    color: #ffffff;
  }
  .sidebar-school-cam-badge {
    position: absolute; bottom: -2px; right: -2px;
    background: #D63678; border-radius: 50%; width: 14px; height: 14px;
    display: flex; align-items: center; justify-content: center; pointer-events: none;
    border: 1.5px solid #1f3559;
  }
  .sidebar-school-cam-badge i { color: #fff; font-size: 6px; }
  .sidebar-chip-actions { display: inline-flex; align-items: center; gap: 0.25rem; margin-left: 0.1rem; }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.25rem 0.35rem 0.95rem;
    border-bottom: 1px solid rgba(255,255,255,0.12);
  }

  .sidebar-brand-art {
    width: 58px;
    height: 58px;
    flex: 0 0 58px;
    border-radius: 16px;
    overflow: hidden;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: 0 14px 24px rgba(7,17,29,0.22);
  }

  .sidebar-brand-art img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .sidebar-kicker {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.66);
    margin-bottom: 0.2rem;
  }

  .sidebar-title {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.25;
    color: #ffffff;
  }

  .sidebar-subtitle {
    display: block;
    margin-top: 0.2rem;
    font-size: 0.74rem;
    font-weight: 700;
    color: rgba(255,255,255,0.72);
  }

  .sidebar-nav {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.45rem;
  }

  .dashboard-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.78rem;
    padding: 0.85rem;
    background: linear-gradient(180deg, #ebf3fb 0%, #f7f9fc 100%);
  }

  .workspace-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.9rem 1rem;
    border-radius: 18px;
    background: linear-gradient(135deg, var(--teacher-blue) 0%, #2b4677 52%, var(--teacher-pink) 100%);
    color: #ffffff;
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: 0 18px 32px rgba(29,49,86,0.22);
  }

  .workspace-heading {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    min-width: 0;
  }

  .workspace-art {
    width: 66px;
    height: 66px;
    flex: 0 0 66px;
    border-radius: 18px;
    overflow: hidden;
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.16);
  }

  .workspace-art img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .workspace-kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: 'Sora', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.72);
    margin-bottom: 0.24rem;
  }

  .workspace-title {
    margin: 0;
    font-family: 'Sora', sans-serif;
    font-size: clamp(1.28rem, 2.4vw, 1.75rem);
    font-weight: 800;
    color: #ffffff;
  }

  .workspace-subtitle {
    margin: 0.3rem 0 0;
    font-size: 0.82rem;
    font-weight: 700;
    color: rgba(255,255,255,0.78);
    line-height: 1.45;
  }

  .workspace-actions {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .dashboard-home-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.48rem;
    padding: 0.68rem 0.9rem;
    border-radius: 14px;
    border: 1px solid rgba(255,255,255,0.16);
    background: rgba(255,255,255,0.14);
    color: #ffffff;
    font-family: 'Sora', sans-serif;
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 12px 24px rgba(7,17,29,0.14);
    transition: transform 0.2s, background 0.2s, border-color 0.2s;
  }

  .dashboard-home-btn:hover {
    transform: translateY(-1px);
    background: rgba(255,255,255,0.2);
    border-color: rgba(255,255,255,0.24);
  }

  .workspace-profile {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.55rem 0.8rem;
    border-radius: 14px;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.16);
    white-space: nowrap;
  }

  .workspace-profile img {
    width: 44px;
    height: 44px;
    object-fit: contain;
  }

  .workspace-profile div {
    min-width: 0;
  }

  .workspace-profile strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.8rem;
    font-weight: 700;
  }

  .workspace-profile span {
    display: block;
    margin-top: 0.16rem;
    font-size: 0.72rem;
    font-weight: 700;
    color: rgba(255,255,255,0.72);
  }

  /* ── Compact summary cards ── */
  .summary-strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.55rem;
    margin-bottom: 0.55rem;
  }

  .summary-card {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.18rem;
    padding: 0.75rem 0.85rem;
    border-radius: 14px;
    color: #ffffff;
    min-height: unset;
    box-shadow: 0 4px 14px rgba(15,23,42,0.14);
  }

  .summary-card.summary-link {
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .summary-card.summary-link:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.2);
  }
  .summary-card.summary-link.is-active {
    box-shadow: 0 12px 26px rgba(15, 23, 42, 0.2);
    outline: 2px solid rgba(255,255,255,0.38);
    outline-offset: -2px;
  }

  .summary-card.students  { background: linear-gradient(135deg, #314a7f 0%, #1d3156 100%); }
  .summary-card.pending   { background: linear-gradient(135deg, #df4a82 0%, #b91c5c 100%); }
  .summary-card.points    { background: linear-gradient(135deg, #f0a43d 0%, #d97706 100%); }
  .summary-card.attendance{ background: linear-gradient(135deg, #d6a16d 0%, #b7763d 100%); }
  .summary-card.absent    { background: linear-gradient(135deg, #f43f5e 0%, #c2143a 100%); }

  .summary-copy { position: relative; z-index: 1; width: 100%; }
  .summary-label {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.68);
    margin-bottom: 0.1rem;
  }
  .summary-value {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 1.5rem;
    font-weight: 800;
    line-height: 1;
  }
  .summary-meta {
    display: block;
    margin-top: 0.2rem;
    font-size: 0.62rem;
    font-weight: 600;
    color: rgba(255,255,255,0.7);
    line-height: 1.3;
  }
  /* Hide 3D images from summary cards */
  .summary-card img { display: none; }

  .teacher-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
    align-items: start;
  }

  .surface-card {
    background: #ffffff;
    border: 1px solid rgba(220,230,241,0.8);
    border-radius: 14px;
    padding: 0.85rem;
    box-shadow: 0 2px 10px rgba(15,23,42,0.05);
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.7rem;
    margin-bottom: 0.8rem;
    padding-bottom: 0.72rem;
    border-bottom: 1px solid var(--teacher-line);
  }

  .section-heading {
    display: flex;
    align-items: flex-start;
    gap: 0.7rem;
    min-width: 0;
  }

  /* Compact section asset — icon area */
  .section-asset {
    width: 34px;
    height: 34px;
    flex: 0 0 34px;
    border-radius: 10px;
    overflow: hidden;
    background: #f0f6ff;
    border: 1px solid var(--teacher-line);
  }
  .section-asset img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    padding: 4px;
  }

  .section-heading h3 {
    margin: 0;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
    font-weight: 800;
    color: var(--teacher-ink);
  }

  .section-heading p {
    margin: 0.2rem 0 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--teacher-muted);
    line-height: 1.45;
  }

  .section-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.46rem 0.72rem;
    border-radius: 999px;
    background: #fff2f8;
    border: 1px solid rgba(207,41,109,0.18);
    color: var(--teacher-pink);
    font-size: 0.74rem;
    font-weight: 800;
  }

  .section-caption {
    margin: 0 0 0.9rem;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--teacher-muted);
    line-height: 1.45;
  }

  .teacher-tab-panels {
    display: flex;
    flex-direction: column;
    gap: 0.78rem;
  }

  .teacher-panel {
    display: none;
  }

  .teacher-panel.active {
    display: block;
  }

  .overview-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .quick-link-card {
    width: 100%;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.95rem;
    text-align: left;
    background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
    border: 1px solid var(--teacher-line);
    border-radius: 16px;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }

  .quick-link-card:hover {
    transform: translateY(-1px);
    border-color: rgba(36, 61, 107, 0.2);
    box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
  }

  .quick-link-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.9rem;
    font-weight: 800;
    color: var(--teacher-ink);
  }

  .quick-link-copy span {
    display: block;
    margin-top: 0.2rem;
    font-size: 0.76rem;
    font-weight: 700;
    line-height: 1.45;
    color: var(--teacher-muted);
  }

  .surface-card.compact {
    height: 100%;
  }

  .student-roster {
    display: grid;
    gap: 0.8rem;
  }

  .student-roster-group {
    display: grid;
    gap: 0.8rem;
  }

  .student-roster-group-title {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.4rem 0.72rem;
    border-radius: 999px;
    background: rgba(36, 61, 107, 0.08);
    color: var(--teacher-blue);
    font-family: 'Sora', sans-serif;
    font-size: 0.76rem;
    font-weight: 800;
  }

  /* ── Compact student roster items ── */
  .student-roster-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.7rem;
    padding: 0.55rem 0.75rem;
    border-radius: 10px;
    background: #f8fafc;
    border: 1px solid #e8edf5;
    border-left: 3px solid var(--teacher-blue);
    box-shadow: none;
    transition: transform 0.16s, background 0.16s;
  }
  .student-roster-item:hover {
    background: #fff;
    transform: translateX(2px);
    box-shadow: 0 3px 12px rgba(36,61,107,0.07);
  }

  .student-roster-copy {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    min-width: 0;
    flex: 1 1 auto;
  }

  .student-roster-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.92rem;
    font-weight: 800;
    color: var(--teacher-ink);
  }

  .student-roster-copy span {
    display: block;
    margin-top: 0.18rem;
    font-size: 0.76rem;
    font-weight: 700;
    line-height: 1.45;
    color: var(--teacher-muted);
  }

  .student-roster-classline {
    color: var(--teacher-blue);
  }

  /* Smaller roster avatar */
  .student-roster-photo {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid var(--teacher-line);
    background: #fff;
    flex: 0 0 32px;
  }

  .student-roster-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--teacher-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .student-roster-copy span {
    display: block;
    margin-top: 0.1rem;
    font-size: 0.68rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--teacher-muted);
  }
  .student-roster-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin-top: 0.3rem;
  }

  /* Compact roster action buttons */
  .student-roster-actions {
    display: flex;
    gap: 0.4rem;
    flex-wrap: nowrap;
    justify-content: flex-end;
    flex: 0 0 auto;
  }
  .quick-link-action {
    border: none;
    border-radius: 999px;
    padding: 0.38rem 0.75rem;
    background: linear-gradient(135deg, var(--teacher-blue) 0%, #2b4677 100%);
    color: #ffffff;
    font-family: 'Sora', sans-serif;
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(36, 61, 107, 0.18);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
    white-space: nowrap;
  }
  .quick-link-action:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(36, 61, 107, 0.24);
  }
  .quick-link-action.secondary {
    background: #eef4fb;
    color: var(--teacher-blue);
    border: 1px solid var(--teacher-line);
    box-shadow: none;
  }

  .leaderboard-card,
  .review-queue-card {
    min-width: 0;
  }

  .attendance-card {
    min-width: 0;
  }

  .attendance-list {
    display: grid;
    gap: 0.72rem;
    max-height: 430px;
    overflow-y: auto;
    padding-right: 0.1rem;
  }

  .attendance-item {
    display: flex;
    align-items: flex-start;
    gap: 0.8rem;
    padding: 0.8rem 0.84rem;
    border-radius: 14px;
    background: #ffffff;
    border: 1px solid var(--teacher-line);
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }

  .attendance-item:hover {
    transform: translateY(-1px);
    border-color: rgba(36,61,107,0.2);
    box-shadow: 0 10px 20px rgba(15,23,42,0.06);
  }

  .attendance-stamp {
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 13px;
    background: linear-gradient(180deg, #314a7f 0%, #243d6b 100%);
    color: #ffffff;
    font-size: 0.94rem;
    box-shadow: 0 10px 20px rgba(29,49,86,0.14);
  }

  .attendance-copy {
    min-width: 0;
    flex: 1 1 auto;
  }

  .attendance-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--teacher-ink);
  }

  .attendance-copy span {
    display: block;
    margin-top: 0.18rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--teacher-muted);
    line-height: 1.4;
  }

  .attendance-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.55rem;
  }

  .attendance-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.38rem;
    padding: 0.35rem 0.62rem;
    border-radius: 999px;
    font-size: 0.71rem;
    font-weight: 800;
  }

  .attendance-pill.started {
    background: #eef6ff;
    color: #1d4ed8;
  }

  .attendance-pill.completed {
    background: #dcfce7;
    color: #15803d;
  }

  .attendance-pill.revisit {
    background: #fff2f8;
    color: #be185d;
  }

  .attendance-pill.time {
    background: #f8fafc;
    color: #475569;
  }

  .attendance-pill.duration {
    background: #fff7ed;
    color: #c2410c;
  }

  .attendance-empty {
    padding: 1.2rem;
    border-radius: 14px;
    background: #f8fbff;
    border: 1px dashed #cbd5e1;
    text-align: center;
    color: var(--teacher-muted);
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.5;
  }

  .student-rank-item {
    display: flex;
    align-items: center;
    gap: 0.72rem;
    padding: 0.72rem 0.8rem;
    border-radius: 14px;
    margin-bottom: 0.68rem;
    background: #ffffff;
    box-shadow: none;
    border: 1px solid var(--teacher-line);
    transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  }

  .student-rank-item:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 20px rgba(15,23,42,0.06);
    border-color: rgba(36,61,107,0.2);
  }

  .rank-badge {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-weight: 900;
    color: white;
    font-size: 0.9rem;
    box-shadow: 0 4px 10px rgba(15,23,42,0.08);
  }

  .rank-1 { background: linear-gradient(180deg, #f0a43d 0%, #ea8300 100%); }
  .rank-2 { background: linear-gradient(180deg, #314a7f 0%, #243d6b 100%); }
  .rank-3 { background: linear-gradient(180deg, #df4a82 0%, #cf296d 100%); }
  .rank-other { background: #e2e8f0; color: #475569; box-shadow: none; }

  .student-avatar {
    width: 38px;
    height: 38px;
    background: #f7fbff;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 1rem;
    color: var(--teacher-blue);
    border: 1px solid var(--teacher-line);
  }

  .student-name {
    flex-grow: 1;
    min-width: 0;
    font-weight: 800;
    font-size: 0.94rem;
    color: var(--teacher-ink);
  }

  .student-rank-copy {
    flex-grow: 1;
    min-width: 0;
  }

  .student-rank-subtitle {
    margin-top: 0.16rem;
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--teacher-muted);
  }

  .student-score {
    font-family: 'Sora', sans-serif;
    color: var(--teacher-orange);
    font-size: 0.96rem;
    font-weight: 800;
    white-space: nowrap;
  }

  /* ── Compact review items ── */
  .review-item {
    background: #f8fafc;
    border: 1px solid #e8edf5;
    border-left: 3px solid var(--teacher-pink);
    border-radius: 10px;
    padding: 0.65rem 0.8rem;
    margin-bottom: 0.5rem;
    position: relative;
    transition: transform 0.18s, background 0.18s, box-shadow 0.18s;
  }
  .review-item:hover {
    background: #fff;
    transform: translateX(2px);
    box-shadow: 0 4px 14px rgba(207,41,109,0.07);
  }

  .student-discussion-text {
    background: #f8fbff;
    padding: 0.82rem;
    border-radius: 12px;
    font-style: italic;
    color: #475569;
    border: 1px dashed #cbd5e1;
    margin: 0.8rem 0;
    font-size: 0.84rem;
  }

  .btn-approve {
    background: linear-gradient(135deg, var(--teacher-pink) 0%, #b92460 100%);
    color: white;
    font-family: 'Sora', sans-serif;
    font-weight: 800;
    border: none;
    padding: 0.72rem 1rem;
    border-radius: 999px;
    cursor: pointer;
    font-size: 0.84rem;
    transition: transform 0.2s, box-shadow 0.2s;
    box-shadow: 0 12px 20px rgba(207,41,109,0.18);
  }

  .btn-approve:hover {
    transform: translateY(-1px);
    box-shadow: 0 14px 24px rgba(207,41,109,0.22);
  }

  /* Club habit verification queue */
  .club-nav-count {
    margin-left: auto; background: var(--teacher-pink); color: #fff;
    border-radius: 999px; padding: 1px 8px; font-size: 0.7rem; font-weight: 800;
  }
  .club-nav-count:empty { display: none; }

  .club-queue-toolbar {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.6rem;
    padding: 0.9rem 0 1rem; border-bottom: 1px solid #eef2f7; margin-bottom: 1rem;
  }
  .club-select-all { display: flex; align-items: center; gap: 0.45rem; font-weight: 700; color: #243d6b; font-size: 0.86rem; cursor: pointer; }
  .club-select-all input { width: 17px; height: 17px; cursor: pointer; }
  .club-selected-count { color: #64748b; font-size: 0.82rem; margin-right: auto; }
  .btn-reject, .btn-refresh-club {
    font-family: 'Sora', sans-serif; font-weight: 800; border-radius: 999px;
    padding: 0.72rem 1rem; font-size: 0.84rem; cursor: pointer;
    transition: transform 0.2s;
  }
  .btn-reject { background: #fff1f2; color: #b91c1c; border: 1px solid #fecaca; }
  .btn-refresh-club { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
  .btn-reject:hover, .btn-refresh-club:hover { transform: translateY(-1px); }

  .club-student-group {
    border: 1px solid #eef2f7; border-radius: 16px;
    padding: 0.9rem 1rem; margin-bottom: 0.85rem; background: #fff;
  }
  .club-student-head {
    display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;
    margin-bottom: 0.6rem;
  }
  .club-student-name { font-weight: 800; color: #243d6b; font-size: 0.95rem; }
  /* Shown when a student filed the same words twice. Amber, not red: it is
     something for the mentor to look at, not a verdict. */
  .club-repeat-flag {
    display: inline-flex; align-items: center; gap: 6px;
    margin-top: 6px; padding: 3px 10px; border-radius: 999px;
    background: #fffbeb; border: 1px solid #fde68a; color: #b45309;
    font-size: 0.7rem; font-weight: 800;
  }

  /* House standings. A strip rather than a list: a mentor glances at this on
     the way to the queue, they do not study it. */
  .club-standings-strip {
    display: grid; grid-template-columns: repeat(4, 1fr);
    gap: 0.6rem; margin: 0 0 1.1rem;
  }
  .club-stand-tile {
    display: flex; align-items: center; gap: 0.55rem;
    padding: 0.7rem 0.85rem; border-radius: 12px;
    background: #f8fafc; border: 1px solid #eef2f7;
  }
  .club-stand-tile .cs-rank { font-size: 0.68rem; font-weight: 800; color: #94a3b8; }
  .club-stand-tile .cs-dot { width: 0.65rem; height: 0.65rem; border-radius: 50%; flex-shrink: 0; }
  .club-stand-tile .cs-name { flex: 1; min-width: 0; font-weight: 800; font-size: 0.8rem; color: #243d6b; }
  .club-stand-tile .cs-pts { font-weight: 800; font-size: 0.85rem; color: #1e2d5a; white-space: nowrap; }
  .club-stand-tile .cs-pts em { font-style: normal; font-size: 0.65rem; color: #94a3b8; margin-left: 2px; }
  @media (max-width: 900px) { .club-standings-strip { grid-template-columns: repeat(2, 1fr); } }

  /* Background and ink both come from the house — Sidq's gold cannot carry
     white lettering, so neither is hard-coded here. */
  .club-house-pill {
    font-size: 0.66rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.6px; padding: 2px 9px; border-radius: 999px;
  }
  .club-student-class { font-size: 0.76rem; color: #94a3b8; }
  .club-log-row {
    display: flex; align-items: flex-start; gap: 0.7rem;
    padding: 0.55rem 0.2rem; border-top: 1px dashed #eef2f7;
  }
  .club-log-row input { margin-top: 3px; width: 16px; height: 16px; cursor: pointer; flex: 0 0 auto; }
  .club-log-main { flex: 1; min-width: 0; }
  .club-log-name { font-weight: 700; color: #1e293b; font-size: 0.87rem; }
  .club-log-desc { font-size: 0.76rem; color: #64748b; line-height: 1.45; }
  .club-log-date { font-size: 0.72rem; color: #94a3b8; white-space: nowrap; }

  /* Value Economy (module 3). The queue reuses the habit queue's rows so a
     mentor is not learning two layouts; only the price badge is new. */
  .ve-log-pts {
    font-weight: 800; font-size: 0.78rem; color: #0f5e55;
    background: #ecfdf5; border-radius: 999px; padding: 3px 9px; white-space: nowrap;
  }
  .ve-log-body {
    font-size: 0.82rem; color: #475569; line-height: 1.55; margin-top: 3px;
    white-space: pre-wrap; word-break: break-word;
  }

  .ve-council-form { display: flex; flex-direction: column; gap: 0.7rem; }
  .ve-council-row { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
  .ve-council-row label { font-weight: 800; color: #243d6b; font-size: 0.84rem; min-width: 4.5rem; }
  .ve-council-row select, .ve-council-row input {
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.42rem 0.7rem;
    font-size: 0.88rem; font-family: inherit; color: #1e293b; background: #fff;
  }
  .ve-council-row input { width: 6.5rem; }
  .ve-council-hint { font-size: 0.76rem; color: #94a3b8; flex: 1; min-width: 12rem; }
  .ve-council-form textarea {
    width: 100%; min-height: 92px; resize: vertical;
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.6rem 0.7rem;
    font-size: 0.88rem; line-height: 1.55; font-family: inherit; color: #1e293b;
  }
  .ve-council-form textarea:focus { outline: none; border-color: #8c1d3f; }
  .ve-council-foot { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
  .ve-council-foot .ve-count { font-size: 0.74rem; font-weight: 800; color: #94a3b8; margin-right: auto; }
  .ve-council-foot .ve-count.is-ok { color: #16a34a; }
  .ve-council-form.is-locked { opacity: 0.55; pointer-events: none; }

  .ve-council-history { margin-top: 1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .ve-council-entry {
    padding: 0.6rem 0.85rem; border-radius: 10px;
    background: #fffbeb; border: 1px solid #fde68a; font-size: 0.84rem; color: #78350f;
  }
  .ve-council-entry-head {
    display: flex; gap: 0.5rem; align-items: center;
    font-size: 0.7rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.5px; color: #92400e; margin-bottom: 3px;
  }
  .ve-council-entry-head span:last-child { margin-left: auto; }

  .custom-modal-overlay {
    display: none;
    position: fixed;
    top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(15, 23, 42, 0.4);
    backdrop-filter: blur(12px);
    z-index: 1050;
    justify-content: center;
    align-items: center;
  }
  .custom-modal {
    background: white;
    border-radius: 20px;
    width: 90%;
    max-width: 600px;
    max-height: 90vh;
    overflow-y: auto;
    padding: 2rem;
    box-shadow: 0 20px 40px rgba(0,0,0,0.2);
    position: relative;
    font-family: 'Nunito', sans-serif;
  }
  .modal-close-btn {
    position: absolute;
    top: 15px; right: 20px;
    background: none; border: none;
    font-size: 1.5rem;
    color: #94a3b8;
    cursor: pointer;
  }
  .modal-close-btn:hover { color: #f43f5e; }
  .grid-summary {
    background: #f1f5f9;
    padding: 15px;
    border-radius: 12px;
    margin: 15px 0;
    border: 1px solid #e2e8f0;
  }

  .login-container {
    max-width: 400px;
    margin: 40px auto;
    text-align: center;
  }

  .pin-input {
    font-size: 2rem;
    letter-spacing: 0.5rem;
    text-align: center;
    border: 3px solid #cbd5e1;
    border-radius: 12px;
    padding: 10px;
    width: 200px;
    margin: 20px auto;
    display: block;
    outline: none;
    transition: border-color 0.3s;
    font-family: 'Fredoka One', cursive;
  }

  .pin-input:focus {
    border-color: var(--teacher-blue);
  }

  @media (max-width: 1100px) {
    .dashboard-shell {
      grid-template-columns: 1fr;
    }

    .sidebar-panel {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
    }

    .sidebar-brand {
      flex: 1 1 auto;
      padding-bottom: 0;
      border-bottom: none;
    }

    .sidebar-nav {
      width: 100%;
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .summary-strip {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .summary-card {
      flex-direction: column;
      text-align: center;
      justify-content: center;
      padding: 1.5rem 0.5rem;
    }
    .summary-meta {
      display: none;
    }
    .teacher-grid {
      grid-template-columns: 1fr;
    }

    .overview-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 720px) {
    .teacher-page {
      font-size: 15px;
    }

    .dashboard-main {
      padding: 0.7rem;
    }

    .workspace-bar {
      flex-wrap: wrap;
      padding: 0.8rem;
    }

      .workspace-actions {
        width: 100%;
        flex-wrap: wrap;
      }

    .workspace-profile {
      width: 100%;
      justify-content: flex-start;
    }

    .sidebar-nav {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .section-header {
      flex-wrap: wrap;
    }

    .summary-strip {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .summary-card {
      flex-direction: column;
      text-align: center;
      justify-content: center;
      padding: 1.5rem 0.5rem;
    }
    .summary-meta {
      display: none;
    }

    .student-roster-item {
      flex-direction: column;
      align-items: flex-start;
    }

    .student-roster-actions {
      width: 100%;
      justify-content: stretch;
    }

    .quick-link-action {
      width: 100%;
    }
  }

  /* === BOOKS READER === */
  /* New compact list (matches student dashboard book accordion look) */
  /* === Activity sheets === */
  .sheet-controls {
    display: flex; gap: 16px; flex-wrap: wrap; margin: 4px 0 18px;
  }
  .sheet-controls label { display: flex; flex-direction: column; gap: 6px; flex: 1 1 200px; }
  .sheet-controls span { font-size: 0.78rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
  .sheet-controls select, .sheet-controls input {
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 9px 12px;
    font-family: inherit; font-size: 0.92rem; background: #fff;
  }
  .sheet-summary { font-size: 0.9rem; color: #475569; font-weight: 600; line-height: 1.6; margin-bottom: 14px; }
  .sheet-summary b { color: #1E2D5A; }
  .sheet-actions { display: flex; gap: 10px; flex-wrap: wrap; }

  .paper-roster { display: flex; flex-direction: column; gap: 8px; }
  .paper-row { display: grid; grid-template-columns: 28px minmax(140px, 1fr) auto auto; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 14px; background: #fff; }
  .paper-row.is-ticked { border-color: #0F5E55; background: #f0fdf9; }
  .paper-row input[type=checkbox] { width: 20px; height: 20px; }
  .paper-row .pr-name { font-weight: 800; color: #1E2D5A; }
  .paper-row .pr-class { font-size: 0.78rem; color: #64748b; font-weight: 600; }
  .paper-row .pr-answer { grid-column: 2 / -1; width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 10px; font: inherit; font-size: 0.88rem; display: none; }
  .paper-row.is-ticked .pr-answer { display: block; }
  .paper-row .pr-photo { font-size: 0.8rem; font-weight: 700; color: #0F5E55; cursor: pointer; white-space: nowrap; }
  .paper-row .pr-photo input { display: none; }
  .paper-row .pr-photo.has-file { color: #16a34a; }
  .pr-status { font-size: 0.75rem; font-weight: 800; padding: 4px 10px; border-radius: 999px; white-space: nowrap; }
  .pr-status.none { background: #f1f5f9; color: #64748b; }
  .pr-status.recorded { background: #fff4e5; color: #b45309; }
  .pr-status.approved { background: #dcfce7; color: #15803d; }
  @media (max-width: 640px) { .paper-row { grid-template-columns: 28px 1fr; } }

  /* The printed sheet. Hidden on screen; the only thing that survives
     printing, so a teacher who hits Ctrl+P gets paper a child can write on
     rather than a screenshot of a dashboard. */
  #sheetPrintRoot { display: none; }
  .psheet { page-break-after: always; font-family: 'Inter', system-ui, sans-serif; color: #111; }
  .psheet:last-child { page-break-after: auto; }
  .psheet-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2pt solid #1E2D5A; padding-bottom: 6pt; margin-bottom: 10pt; }
  .psheet-school { font-size: 10pt; color: #555; }
  .psheet-title { font-size: 16pt; font-weight: 800; color: #1E2D5A; margin: 2pt 0 0; }
  .psheet-who { text-align: right; font-size: 11pt; }
  .psheet-who strong { display: block; font-size: 14pt; }
  .psheet-table { width: 100%; border-collapse: collapse; margin-bottom: 10pt; }
  .psheet-table th, .psheet-table td { border: 0.75pt solid #999; padding: 3pt 5pt; font-size: 9.5pt; }
  .psheet-table th { background: #f1f5f9; font-weight: 700; text-align: center; }
  .psheet-table th.q { text-align: left; width: 46%; }
  .psheet-table td.q { text-align: left; }
  .psheet-table tr.sec td { background: #fdf2e7; font-weight: 800; color: #9a5a16; }
  .psheet-box { width: 7.7%; height: 20pt; }
  .psheet-disc { font-size: 10pt; margin-top: 4pt; }
  .psheet-disc b { display: block; margin-bottom: 5pt; }
  .psheet-line { border-bottom: 0.75pt solid #bbb; height: 17pt; }
  .psheet-foot { margin-top: 8pt; font-size: 8pt; color: #777; display: flex; justify-content: space-between; }

  @media print {
    @page { size: A4 portrait; margin: 12mm; }
    body > *:not(#teacherDashboardView) { display: none !important; }
    #teacherDashboardView > *:not(#sheetPrintRoot) { display: none !important; }
    .sidebar-panel, .mobile-bottom-actions, .teacher-topbar { display: none !important; }
    #sheetPrintRoot { display: block; }
  }

  .teacher-book-list {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    margin-top: 1rem;
  }
  .teacher-book-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.1rem 1rem 1.35rem;
    background: #ffffff;
    border-radius: 16px;
    border: 1px solid rgba(41, 65, 109, 0.08);
    box-shadow: 0 8px 22px rgba(41, 65, 109, 0.07), 0 1px 3px rgba(41, 65, 109, 0.04);
    cursor: pointer;
    overflow: hidden;
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }
  .teacher-book-row::before {
    content: '';
    position: absolute;
    left: 0; top: 14%; bottom: 14%;
    width: 4px;
    border-radius: 0 4px 4px 0;
    background: linear-gradient(180deg, #df4a82 0%, #cf296d 100%);
    box-shadow: 0 4px 14px rgba(207, 41, 109, 0.25);
  }
  .teacher-book-row:nth-child(2)::before { background: linear-gradient(180deg, #f0a43d 0%, #ea8300 100%); box-shadow: 0 4px 14px rgba(234,131,0,0.25); }
  .teacher-book-row:nth-child(3)::before { background: linear-gradient(180deg, #4f6dbb 0%, #29416d 100%); box-shadow: 0 4px 14px rgba(41, 65, 109, 0.25); }
  .teacher-book-row:nth-child(4)::before { background: linear-gradient(180deg, #d6a16d 0%, #cb955d 100%); }
  .teacher-book-row:nth-child(5)::before { background: linear-gradient(180deg, #34d399 0%, #059669 100%); }
  .teacher-book-row:nth-child(6)::before { background: linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%); }
  .teacher-book-row:hover,
  .teacher-book-row:focus-visible {
    transform: translateY(-2px);
    border-color: rgba(207, 41, 109, 0.25);
    box-shadow: 0 14px 28px rgba(41, 65, 109, 0.12), 0 3px 8px rgba(207, 41, 109, 0.10);
    outline: none;
  }
  .teacher-book-num {
    width: 56px;
    height: 56px;
    flex: 0 0 56px;
    border-radius: 16px;
    background: linear-gradient(135deg, #df4a82 0%, #cf296d 100%);
    color: #ffffff;
    font-family: 'Sora', sans-serif;
    font-weight: 800;
    font-size: 1.4rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 10px 20px rgba(207, 41, 109, 0.28), inset 0 1px 0 rgba(255,255,255,0.25);
  }
  .teacher-book-row:nth-child(2) .teacher-book-num { background: linear-gradient(135deg, #f0a43d 0%, #ea8300 100%); box-shadow: 0 10px 20px rgba(234,131,0,0.28), inset 0 1px 0 rgba(255,255,255,0.25); }
  .teacher-book-row:nth-child(3) .teacher-book-num { background: linear-gradient(135deg, #4f6dbb 0%, #29416d 100%); box-shadow: 0 10px 20px rgba(41,65,109,0.28), inset 0 1px 0 rgba(255,255,255,0.25); }
  .teacher-book-row:nth-child(4) .teacher-book-num { background: linear-gradient(135deg, #d6a16d 0%, #cb955d 100%); }
  .teacher-book-row:nth-child(5) .teacher-book-num { background: linear-gradient(135deg, #34d399 0%, #059669 100%); }
  .teacher-book-row:nth-child(6) .teacher-book-num { background: linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%); }
  .teacher-book-meta {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .teacher-book-meta::before {
    content: 'BOOK';
    font-family: 'Sora', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--teacher-muted);
    line-height: 1;
  }
  .teacher-book-meta strong {
    font-family: 'Sora', sans-serif;
    font-weight: 800;
    font-size: 0.98rem;
    color: var(--teacher-ink);
    line-height: 1.3;
  }
  .teacher-book-meta span {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--teacher-muted);
  }
  .teacher-book-chev {
    color: #94a3b8;
    font-size: 0.95rem;
    flex: 0 0 auto;
    transition: color 0.18s ease, transform 0.18s ease;
  }
  .teacher-book-row:hover .teacher-book-chev {
    color: #cf296d;
    transform: translateX(3px);
  }
  .teacher-book-row.locked {
    cursor: not-allowed;
    background: #f8fafc;
    opacity: 0.72;
  }
  .teacher-book-row.locked::before {
    background: linear-gradient(180deg, #cbd5e1 0%, #94a3b8 100%) !important;
    box-shadow: none !important;
  }
  .teacher-book-row.locked:hover {
    transform: none;
    border-color: rgba(41, 65, 109, 0.08);
    box-shadow: 0 8px 22px rgba(41, 65, 109, 0.07), 0 1px 3px rgba(41, 65, 109, 0.04);
  }
  .teacher-book-row.locked .teacher-book-num {
    background: linear-gradient(135deg, #cbd5e1 0%, #94a3b8 100%) !important;
    box-shadow: 0 4px 10px rgba(148,163,184,0.18) !important;
  }
  .teacher-book-row.locked .teacher-book-chev {
    color: #94a3b8;
  }
  @media (max-width: 480px) {
    .teacher-book-row { padding: 0.85rem 0.85rem 0.85rem 1.1rem; gap: 0.7rem; border-radius: 14px; }
    .teacher-book-num { width: 44px; height: 44px; flex: 0 0 44px; font-size: 1.05rem; border-radius: 12px; }
    .teacher-book-meta::before { font-size: 0.58rem; letter-spacing: 0.13em; }
    .teacher-book-meta strong { font-size: 0.88rem; }
    .teacher-book-meta span { font-size: 0.7rem; }
  }

  .books-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 1.5rem;
    margin-top: 1rem;
  }
  .book-card {
    background: #fff;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 6px 24px rgba(15,23,42,0.08);
    cursor: pointer;
    transition: transform 0.25s, box-shadow 0.25s;
    border: 2px solid transparent;
  }
  .book-card:hover {
    transform: translateY(-6px);
    box-shadow: 0 14px 36px rgba(15,23,42,0.14);
    border-color: var(--teacher-pink);
  }
  .book-card-cover {
    width: 100%;
    background-size: contain;
    background-position: center;
    background-repeat: no-repeat;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #fff;
    padding: 1.5rem;
    text-align: center;
    position: relative;
    border-bottom: 2px solid rgba(36, 61, 107, 0.10);
  }
  .book-card-cover .book-badge {
    position: absolute;
    top: 12px; right: 12px;
    background: rgba(255,255,255,0.2);
    backdrop-filter: blur(6px);
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 0.7rem;
    font-weight: 700;
  }
  .book-card-info {
    padding: 1rem 1.2rem;
  }
  .book-card-info strong {
    display: block;
    font-size: 0.95rem;
    color: var(--teacher-ink);
    margin-bottom: 0.2rem;
  }
  .book-card-info span {
    font-size: 0.8rem;
    color: var(--teacher-muted);
  }
  .book-card-btn {
    display: block;
    width: calc(100% - 2.4rem);
    margin: 0 1.2rem 1rem;
    padding: 10px;
    background: var(--teacher-blue);
    color: #fff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
    transition: background 0.2s;
  }
  .book-card-btn:hover { background: var(--teacher-pink); }
  .book-card.coming-soon { opacity: 0.85; cursor: default; }
  .book-card.coming-soon:hover { transform: none; box-shadow: 0 6px 24px rgba(15,23,42,0.08); border-color: transparent; }
  .book-card.coming-soon .book-card-btn { background: #94a3b8; cursor: default; }
  .book-card.coming-soon .book-card-btn:hover { background: #94a3b8; }
  .coming-soon-badge { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); background: rgba(0,0,0,0.6); backdrop-filter: blur(6px); color: #fff; padding: 8px 18px; border-radius: 24px; font-size: 0.85rem; font-weight: 700; letter-spacing: 0.5px; z-index: 2; }

  /* Book Reader Modal */
  .book-reader-overlay {
    position: fixed;
    inset: 0;
    background: rgba(12, 23, 48, 0.92);
    backdrop-filter: blur(8px);
    z-index: 99999;
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .book-reader-overlay.active { display: flex; }
  .book-reader-header {
    width: 100%;
    max-width: 900px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 20px;
    color: #fff;
  }
  .book-reader-header h3 {
    font-family: 'Sora', sans-serif;
    font-size: 1.1rem;
    margin: 0;
    color: #fff;
  }
  .book-reader-close {
    background: rgba(255,255,255,0.15);
    border: none;
    color: #fff;
    width: 42px; height: 42px;
    border-radius: 50%;
    font-size: 1.2rem;
    cursor: pointer;
    transition: background 0.2s;
  }
  .book-reader-close:hover { background: var(--teacher-pink); }
  .book-reader-canvas-wrap {
    flex: 1;
    min-height: 0;
    width: 100%;
    max-width: 900px;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 0 12px 12px;
    -webkit-user-select: none;
    user-select: none;
    touch-action: pan-y;
    overscroll-behavior: contain;
    perspective: 2200px;
    perspective-origin: center center;
  }
  .book-reader-page-shell {
    position: relative;
    display: inline-flex;
    justify-content: center;
    align-items: flex-start;
    max-width: 100%;
    transform-origin: center center;
    transform-style: preserve-3d;
    backface-visibility: hidden;
    will-change: transform, opacity, filter;
    isolation: isolate;
    --page-turn-gloss: 0;
    --page-turn-shadow: 0;
    --page-turn-direction: to right;
  }
  .book-reader-page-shell::before {
    content: '';
    position: absolute;
    inset: 14px 10px;
    border-radius: 10px;
    pointer-events: none;
    background: linear-gradient(var(--page-turn-direction), rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 18%, rgba(8,15,30,0.18) 48%, rgba(8,15,30,0.4) 100%);
    opacity: var(--page-turn-gloss);
    transition: opacity 120ms ease;
  }
  .book-reader-page-shell::after {
    content: '';
    position: absolute;
    inset: 18px 14px;
    border-radius: 12px;
    pointer-events: none;
    background: linear-gradient(var(--page-turn-direction), rgba(2,6,23,0.34) 0%, rgba(2,6,23,0.16) 22%, rgba(2,6,23,0) 60%);
    opacity: var(--page-turn-shadow);
    filter: blur(18px);
    transition: opacity 120ms ease;
    transform: translateZ(-1px);
  }
  .book-reader-canvas-wrap canvas {
    position: relative;
    z-index: 1;
    max-width: 100%;
    border-radius: 4px;
    box-shadow: 0 14px 34px rgba(0,0,0,0.28);
    backface-visibility: hidden;
  }
  .book-reader-nav {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 20px 16px;
  }
  .book-reader-nav button {
    background: rgba(255,255,255,0.15);
    border: none;
    color: #fff;
    width: 44px; height: 44px;
    border-radius: 50%;
    font-size: 1.1rem;
    cursor: pointer;
    transition: background 0.2s;
  }
  .book-reader-nav button:hover { background: var(--teacher-pink); }
  .book-reader-nav button:disabled { opacity: 0.3; cursor: default; }
  .book-reader-nav span {
    color: #fff;
    font-weight: 700;
    font-size: 0.95rem;
    min-width: 100px;
    text-align: center;
  }
  .book-reader-lock {
    color: rgba(255,255,255,0.5);
    font-size: 0.75rem;
    padding-bottom: 10px;
  }
  .book-reader-lock i { margin-right: 4px; }
  @media (max-width: 600px) {
    .books-grid { grid-template-columns: 1fr 1fr; gap: 0.8rem; }
    .book-card-cover { padding: 1rem; }
  }

  .sidebar-cam-badge, .school-cam-badge {
    position: absolute;
    bottom: -5px;
    right: -5px;
    width: 28px;
    height: 28px;
    background: linear-gradient(135deg, #d63678 0%, #e46c2e 100%);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 0.75rem;
    border: 2px solid white;
    box-shadow: 0 4px 10px rgba(0,0,0,0.15);
    cursor: pointer;
    transition: transform 0.2s;
  }
  .sidebar-cam-badge:hover, .school-cam-badge:hover {
    transform: scale(1.1);
  }

  /* ============================================================
     DESKTOP POLISH — Teacher Dashboard
     Brand colors, modern cards, responsive, logout highlight.
     ============================================================ */
  :root {
    --brand-primary: #29416d;
    --brand-secondary: #cf296d;
    --brand-tertiary: #ea8300;
    --brand-success: #34d399;
    --brand-danger: #ef4444;
  }

  @media (min-width: 1280px) {
    .teacher-page .app-container { grid-template-columns: 260px minmax(0, 1fr) !important; }
  }
  @media (min-width: 1600px) {
    .teacher-page .app-container { grid-template-columns: 280px minmax(0, 1fr) !important; }
    .teacher-page .hero-grid { gap: 1.5rem !important; }
  }

  .teacher-page .hero-card,
  .teacher-page .card-white,
  .teacher-page .section-card,
  .teacher-page .widget-card,
  .teacher-page .panel-card {
    border-radius: 20px !important;
    box-shadow: 0 6px 22px rgba(41, 65, 109, 0.08), 0 1px 3px rgba(41, 65, 109, 0.04) !important;
    border: 1px solid rgba(41, 65, 109, 0.06) !important;
    transition: transform 0.25s ease, box-shadow 0.25s ease !important;
  }
  .teacher-page .hero-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 14px 34px rgba(41, 65, 109, 0.12), 0 3px 8px rgba(41, 65, 109, 0.05) !important;
  }

  .teacher-page .hero-card.card-green  { background: linear-gradient(135deg, rgba(52, 211, 153, 0.10), rgba(255,255,255,0.95)) !important; border-left: 4px solid var(--brand-success) !important; }
  .teacher-page .hero-card.card-yellow { background: linear-gradient(135deg, rgba(234, 131, 0, 0.10), rgba(255,255,255,0.95)) !important; border-left: 4px solid var(--brand-tertiary) !important; }
  .teacher-page .hero-card.card-orange { background: linear-gradient(135deg, rgba(207, 41, 109, 0.10), rgba(255,255,255,0.95)) !important; border-left: 4px solid var(--brand-secondary) !important; }
  .teacher-page .hero-card.card-blue   { background: linear-gradient(135deg, rgba(41, 65, 109, 0.10), rgba(255,255,255,0.95)) !important; border-left: 4px solid var(--brand-primary) !important; }

  .teacher-page .metric-illustration,
  .teacher-page .summary-card-illustration { opacity: 0.85; max-width: 110px !important; }

  .teacher-page .btn-logout,
  .teacher-page .btn-outline-light.btn-logout {
    background: linear-gradient(135deg, #ef4444 0%, #cf296d 100%) !important;
    color: #ffffff !important;
    border: 1px solid rgba(239, 68, 68, 0.4) !important;
    box-shadow: 0 6px 16px rgba(239, 68, 68, 0.28) !important;
    font-weight: 700 !important;
  }
  .teacher-page .btn-logout:hover { background: linear-gradient(135deg, #dc2626 0%, #b91c5e 100%) !important; transform: translateY(-1px); box-shadow: 0 10px 22px rgba(239, 68, 68, 0.36) !important; }
  .teacher-page .btn-logout i { color: #ffffff !important; }

  .teacher-page .nav-item.active,
  .teacher-page .nav-link.active,
  .teacher-page a.nav-item.active {
    background: linear-gradient(90deg, rgba(207, 41, 109, 0.18), transparent) !important;
    border-left: 3px solid var(--brand-secondary) !important;
    color: #ffffff !important;
  }

  @media (max-width: 1199px) and (min-width: 768px) {
    .teacher-page .app-container { grid-template-columns: 200px minmax(0, 1fr) !important; }
    .teacher-page .hero-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 1rem !important; }
  }
  @media (max-width: 767px) {
    .teacher-page .app-container { grid-template-columns: 1fr !important; }
    .teacher-page .top-nav { flex-direction: row !important; flex-wrap: wrap !important; padding: 0.6rem 0.8rem !important; gap: 0.5rem !important; border-right: none !important; border-bottom: 1px solid rgba(255,255,255,0.08) !important; }
    .teacher-page .nav-brand { padding: 0 !important; border-bottom: none !important; flex: 1 1 auto; }
    .teacher-page .brand-mark { width: 42px !important; height: 42px !important; }
    .teacher-page .nav-list, .teacher-page .nav-actions { width: 100% !important; }
    .teacher-page .hero-grid { grid-template-columns: 1fr !important; gap: 0.8rem !important; }
    .teacher-page .metric-illustration, .teacher-page .summary-card-illustration { max-width: 80px !important; }
    .teacher-page .hero-card { padding: 1rem !important; }
  }

  .register-table-wrapper {
    overflow-x: auto;
    margin-top: 1rem;
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(15,23,42,0.06);
    border: 1px solid rgba(41, 65, 109, 0.08);
  }
  .register-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
    text-align: center;
  }
  .register-table th, .register-table td {
    padding: 8px 4px;
    border: 1px solid #e2e8f0;
  }
  .register-table th {
    background: #f8fafc;
    color: var(--teacher-ink);
    font-weight: 700;
  }
  .register-table td.student-name {
    text-align: left;
    padding-left: 12px;
    font-weight: 600;
    white-space: nowrap;
    position: sticky;
    left: 0;
    background: #fff;
    z-index: 1;
    border-right: 2px solid #cbd5e1;
  }
  .register-table th.student-name-header {
    text-align: left;
    padding-left: 12px;
    position: sticky;
    left: 0;
    background: #f8fafc;
    z-index: 2;
    border-right: 2px solid #cbd5e1;
  }
  .register-table td i.fa-check { color: #10b981; font-size: 0.9rem; }
  .register-table td i.fa-times { color: #f43f5e; font-size: 0.9rem; }
  .register-class-title {
    font-family: 'Sora', sans-serif;
    color: var(--teacher-ink);
    margin: 1.5rem 0 0.5rem 0;
    font-size: 1.1rem;
  }
  .register-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    align-items: center;
    margin-bottom: 1rem;
  }
  .register-controls input[type="month"] {
    padding: 8px 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-family: inherit;
    font-size: 0.9rem;
    outline: none;
  }
  .register-controls button {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    color: #fff;
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .register-controls button:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(16,185,129,0.3);
  }

  .mobile-bottom-actions { display: none; }
  @media (max-width: 760px) {
    .sidebar-chip-actions { display: none !important; }
    .teacher-page .dashboard-main { padding-bottom: 82px !important; }
    .mobile-bottom-actions {
      display: flex;
      position: fixed;
      bottom: 0; left: 0; right: 0;
      background: #ffffff;
      border-top: 1px solid rgba(0,0,0,0.07);
      box-shadow: 0 -4px 16px rgba(30,45,90,0.10);
      z-index: 1000;
      justify-content: space-around;
      align-items: center;
      padding: 8px 4px calc(8px + env(safe-area-inset-bottom)) 4px;
    }
    .mobile-action-btn {
      display: flex; flex-direction: column; align-items: center;
      gap: 3px; background: transparent; border: none;
      color: #64748b; font-size: 10px; font-weight: 700; cursor: pointer;
      flex: 1; padding: 4px 2px;
    }
    .mobile-action-btn i {
      font-size: 17px; color: #475569; margin-bottom: 1px;
      padding: 7px; border-radius: 12px; background: #f1f5f9;
      transition: background 0.2s, color 0.2s;
    }
    .mobile-action-btn.active i { color: #fff; background: linear-gradient(135deg, #1E2D5A, #3b55a0); }
    .mobile-action-btn.active { color: #1E2D5A; }
    .mobile-action-btn.logout i { color: #ffffff; background: #dc2626; }
    .mobile-action-btn.logout { color: #dc2626; }
  }

  /* ── The shell holds still; only the page inside it scrolls ─────────────
     Every dashboard was built as a grid of 'min-height: 100vh', so a tall
     page simply grew it and the DOCUMENT scrolled. The inner
     'overflow-y: auto' never engaged, because .dashboard-main had no height to
     overflow — which is why the sidebar and the bar at the top rode up and
     off the screen together with the content.

     Giving the shell an exact viewport height is the whole fix: .dashboard-main
     becomes the only scroller on the page, and .sidebar-panel and .workspace-bar
     stay where they are.

     Desktop only. Below 901px the sidebar is an off-canvas drawer and the
     page is meant to scroll as one piece; pinning things there would fight
     the mobile layout instead of helping it.

     100dvh follows 100vh so a phone-sized desktop window still fills the
     visible area when the browser chrome collapses; browsers that do not
     know the unit keep the line above. */
  @media (min-width: 901px) {
    .dashboard-shell {
      min-height: 0;
      height: 100vh;
      height: 100dvh;
    }

    .sidebar-panel {
      min-height: 0;
      overflow-y: auto;
    }

    .dashboard-main {
      min-height: 0;
      overflow-y: auto;
      padding-top: 0;
    }

    /* A flex item shrinks before it overflows. .dashboard-main is a flex column, so
       the moment the shell got a real height its children stopped being as
       tall as their content and started being as tall as the space left over
       — the students list squashed to fit and the rest was simply cut off,
       with nothing to scroll because nothing overflowed.

       flex-shrink: 0 is what turns a squashed column back into a scrolling
       one. It is the other half of giving the shell a height, not a tweak. */
    .dashboard-main > * { flex-shrink: 0; }


    .workspace-bar {
      position: sticky;
      top: 0;
      z-index: 30;
      border-top-left-radius: 0;
      border-top-right-radius: 0;
    }
  }

</style>
<!-- Warm Bento: the shared dashboard look. After this page's own <style> so it wins on order. -->
<link rel="stylesheet" href="/kidba_assets/css/dashboard-bento.css?v=1">

<div class="teacher-page">

  <!-- DASHBOARD VIEW -->
  <div id="teacherDashboardView" class="dashboard-shell d-none">
    <aside class="sidebar-panel">
      <!-- Identity block. It used to sit on one line — avatar, name, a pill
           holding the school logo, the school name and two icon buttons — so
           on any real school name the name was ellipsised to "Al-Noor P..."
           and the buttons were squeezed against the edge. Name and school are
           stacked now, and the two actions have their own row. -->
      <div class="sidebar-brand ds-sidebar-brand">
        <div class="ds-sidebar-id">
          <div class="sidebar-brand-art" id="sidebarAvatarClickArea" title="Click to change photo" role="button" tabindex="0" style="position:relative; cursor:pointer; overflow:visible;">
            <img id="sidebarProfilePhoto" src="/kidba_assets/img/3d_teacher.png" alt="Teacher profile" style="border-radius:50%; width:100%; height:100%; object-fit:cover;">
            <div class="sidebar-cam-badge"><i class="fas fa-camera"></i></div>
            <input type="file" id="teacherProfileFileInput" accept="image/*" style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10;">
          </div>
          <div class="ds-sidebar-id-text">
            <span class="ds-sidebar-title" id="sidebarProfileName">Teacher Name</span>
            <span class="ds-sidebar-sub" id="welcomeName">School</span>
          </div>
        </div>

        <div class="sidebar-chip-actions">
          <button class="sidebar-icon-btn home" type="button" onclick="window.location.href='auth.html'" title="Home" aria-label="Home"><i class="fas fa-house"></i><span>Home</span></button>
          <button class="sidebar-icon-btn logout" type="button" onclick="logoutTeacher()" title="Logout" aria-label="Logout"><i class="fas fa-sign-out-alt"></i><span>Logout</span></button>
        </div>
        <!-- The school logo used to ride in the identity pill. It is loaded by
             JS, so it stays in the DOM, hidden — the school's name is the part
             a teacher needs to read. -->
        <img id="schoolLogoImg" src="/kidba_assets/img/3d_school.png" alt="" hidden>
      </div>
      <ul class="sidebar-nav">
        <li class="active" data-section="overview" onclick="switchTeacherSection('overview')"><span class="nav-badge overview"><i class="fas fa-chart-pie"></i></span><span>Today</span></li>
        <li data-section="reviews" onclick="switchTeacherSection('reviews')"><span class="nav-badge review"><i class="fas fa-clipboard-check"></i></span><span>Reviews</span></li>
        <li data-section="club" onclick="switchTeacherSection('club')"><span class="nav-badge" style="background:linear-gradient(135deg,#1E2D5A,#C99A6B);color:#fff;"><i class="fas fa-shield-halved"></i></span><span>Club Habits</span><span class="club-nav-count" id="clubNavCount"></span></li>
        <li data-section="rankings" onclick="switchTeacherSection('rankings')"><span class="nav-badge reports"><i class="fas fa-medal"></i></span><span>Rankings</span></li>
        <li data-section="register" onclick="switchTeacherSection('register')"><span class="nav-badge overview" style="background:linear-gradient(135deg,#3b82f6,#2563eb);"><i class="fas fa-calendar-alt"></i></span><span>Monthly Log</span></li>
        <!-- Not a section: the wall is its own page, web only, and only for a
             community school whose wall has been unlocked. Shown by
             refreshWallNav() once the school doc has loaded. -->
        <li data-section="sheets" onclick="switchTeacherSection('sheets')"><span class="nav-badge" style="background:linear-gradient(135deg,#0F5E55,#1E2D5A);color:#fff;"><i class="fas fa-print"></i></span><span>Activity Sheets</span></li>
        <li id="teacherNavWall" class="d-none" onclick="window.location.href='/school-wall'"><span class="nav-badge" style="background:linear-gradient(135deg,#E08020,#C99A6B);color:#fff;"><i class="fas fa-images"></i></span><span>School Wall</span></li>
      </ul>
      <div class="sidebar-note">
        <img src="/kidba_assets/img/3d_student.png" alt="Student 3D icon">
        <div>
          <strong>Daily goal</strong>
          <span>Review what your students sent in.</span>
        </div>
      </div>
    </aside>

    <div class="dashboard-main">
      <div class="teacher-tab-panels">
        <section id="teacherPanelOverview" class="teacher-panel active">
          <div class="role-overview-head">
            <h2>Today&apos;s work</h2>
            <label class="role-filter">Class
              <select id="teacherWorkClass"><option value="">All classes</option></select>
            </label>
          </div>
          <div class="role-overview-grid">
            <section class="surface-card role-overview-card">
              <h3>Pending reviews</h3>
              <p id="overviewReviewSummary" aria-live="polite">Loading reviews…</p>
              <button class="role-primary-action" type="button" id="reviewNextBtn" disabled>Review next</button>
            </section>
            <section class="surface-card role-overview-card">
              <h3>Activity attendance</h3>
              <p id="overviewAttendanceSummary" aria-live="polite">Loading today&apos;s activity…</p>
              <button class="role-secondary-action" type="button" onclick="switchTeacherSection('attendance')">View attendance</button>
            </section>
          </div>
          <section class="surface-card role-overview-card" id="teacherUpNext" hidden>
            <h3>Up next</h3>
            <ul class="role-next-list" id="teacherUpNextList"></ul>
          </section>
      <!-- Five numbers, one card shape (.ds-stat, dashboard-ui.css). These
           used to be two separate rows in two different styles — a 2-up of
           wide cards and a 3-up of centred mini cards — every rule written
           inline, so nothing here matched any other dashboard. -->
      <div class="ds-stats ds-stats-4" style="padding:16px 16px 4px;">

        <div class="ds-stat" role="button" tabindex="0" onclick="switchTeacherSection('students')">
          <span class="ds-stat-icon"><i class="fas fa-user-graduate"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Students</span>
            <strong class="ds-stat-value" id="teacherStudentCount">0</strong>
          </span>
        </div>

        <div class="ds-stat is-accent" role="button" tabindex="0" onclick="switchTeacherSection('reviews')">
          <span class="ds-stat-icon"><i class="fas fa-clipboard-check"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">To Review</span>
            <strong class="ds-stat-value" id="teacherPendingReviews">0</strong>
          </span>
        </div>

        <div class="ds-stat is-info" role="button" tabindex="0" onclick="switchTeacherSection('rankings')">
          <span class="ds-stat-icon"><i class="fas fa-medal"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Top Points</span>
            <strong class="ds-stat-value" id="teacherTopPoints">0</strong>
          </span>
        </div>

        <div class="ds-stat is-positive" role="button" tabindex="0" onclick="switchTeacherSection('attendance')">
          <span class="ds-stat-icon"><i class="fas fa-check-circle"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Active Today</span>
            <strong class="ds-stat-value" id="teacherAttendanceCount">0</strong>
          </span>
        </div>

        <div class="ds-stat is-danger" role="button" tabindex="0" onclick="switchTeacherSection('absent')">
          <span class="ds-stat-icon"><i class="fas fa-circle-xmark"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Absent</span>
            <strong class="ds-stat-value" id="teacherAbsentCount">0</strong>
          </span>
        </div>

      </div>

        </section>

        <section id="teacherPanelStudents" class="teacher-panel">
          <section class="surface-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Students by Class</h3>
                  <p id="teacherRosterSummary" class="ds-caption">Learners in your classes.</p>
                </div>
              </div>
              <span class="section-chip" id="teacherRosterClassChip"><i class="fas fa-user-group"></i> Loading classes</span>
            </div>
            <div id="teacherStudentRoster" class="student-roster">
              <!-- Injected via JS -->
            </div>
          </section>
        </section>

        <section id="teacherPanelReviews" class="teacher-panel">
          <section class="surface-card review-queue-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Grading &amp; Reviews</h3>
                  <p>Review discussion answers, inspect sheets and award class points.</p>
                </div>
              </div>
              <span class="section-chip" id="pendingCountBadge">0</span>
            </div>
            <p class="section-caption">Review your students' discussion answers and award them points.</p>
            <div id="reviewsList">
              <!-- Injected via JS -->
            </div>
          </section>
        </section>

        <section id="teacherPanelAttendance" class="teacher-panel">
          <section class="surface-card attendance-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Activity Attendance</h3>
                  <p>See which students opened an activity today, when they started and how long the task took.</p>
                </div>
              </div>
              <span class="section-chip" id="attendanceDateBadge"><i class="fas fa-calendar-day"></i> Today</span>
              <!-- Community schools only, and web only. Carries today's date,
                   the chapters that were opened and every student who took
                   part straight into the wall composer, so a teacher writing
                   up the day types none of it a second time. -->
              <button type="button" class="section-chip" id="shareDayBtn"
                style="display:none; cursor:pointer; border:none;"
                onclick="shareDayToWall()">
                <i class="fas fa-share-nodes"></i> Share today to the wall
              </button>
            </div>
            <div id="attendanceList" class="attendance-list">
              <!-- Injected via JS -->
            </div>
          </section>
        <section id="teacherPanelAbsent" class="teacher-panel">
          <section class="surface-card attendance-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Absent Students</h3>
                  <p>Learners who have not opened any activities today.</p>
                </div>
              </div>
              <span class="section-chip" id="absentDateBadge"><i class="fas fa-calendar-times"></i> Today</span>
            </div>
            <div id="absentList" class="attendance-list">
              <!-- Injected via JS -->
            </div>
          </section>
        </section>

        </section>

        <section id="teacherPanelClub" class="teacher-panel">
          <section class="surface-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Club Habits — Mentor Verification</h3>
                  <p>Students tick a daily habit; nothing is earned until you approve it. Approve a whole day in one pass.</p>
                </div>
              </div>
              <span class="section-chip" id="clubQueueChip"><i class="fas fa-clock"></i> Loading</span>
            </div>

            <div class="club-standings-strip" id="clubStandingsStrip"></div>

            <div class="club-queue-toolbar">
              <label class="club-select-all">
                <input type="checkbox" id="clubSelectAll" onchange="window.toggleAllClubLogs(this.checked)">
                <span>Select all</span>
              </label>
              <span class="club-selected-count" id="clubSelectedCount">0 selected</span>
              <button class="btn-approve" type="button" onclick="window.reviewSelectedClubLogs('approve')">
                <i class="fas fa-check"></i> Approve selected
              </button>
              <button class="btn-reject" type="button" onclick="window.reviewSelectedClubLogs('reject')">
                <i class="fas fa-rotate-left"></i> Send back
              </button>
              <button class="btn-refresh-club" type="button" onclick="window.loadClubQueue()">
                <i class="fas fa-rotate-right"></i> Refresh
              </button>
            </div>

            <div id="clubQueueList">
              <div style="text-align:center;color:#64748b;padding:2rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
            </div>
          </section>

          <section class="surface-card" style="margin-top:1rem;">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Value Credits — Council Review</h3>
                  <p>The larger acts, worth 20 to 100 credits. Read what the student wrote before you award it — the amount comes from the category, not from you.</p>
                </div>
              </div>
              <span class="section-chip" id="veQueueChip"><i class="fas fa-clock"></i> Loading</span>
            </div>

            <div class="club-queue-toolbar">
              <label class="club-select-all">
                <input type="checkbox" id="veSelectAll" onchange="window.toggleAllValueEntries(this.checked)">
                <span>Select all</span>
              </label>
              <span class="club-selected-count" id="veSelectedCount">0 selected</span>
              <button class="btn-approve" type="button" onclick="window.reviewSelectedValueEntries('approve')">
                <i class="fas fa-check"></i> Award selected
              </button>
              <button class="btn-reject" type="button" onclick="window.reviewSelectedValueEntries('reject')">
                <i class="fas fa-rotate-left"></i> Send back
              </button>
              <button class="btn-refresh-club" type="button" onclick="window.loadValueQueue()">
                <i class="fas fa-rotate-right"></i> Refresh
              </button>
            </div>

            <div id="veQueueList">
              <div style="text-align:center;color:#64748b;padding:2rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
            </div>
          </section>

          <!-- Filing a complaint costs a whole house points, so it is the
               school admin's to do, not a mentor's. The panel is rendered for
               everyone and disabled with a reason for anyone who may not use
               it — hiding it would leave a mentor wondering where it went. -->
          <section class="surface-card ve-council-card" style="margin-top:1rem;">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Values Council — House Complaint</h3>
                  <p>If one member of a house breaks the code, the house answers for it. The penalty comes off the house total only — no student's own credits are touched.</p>
                </div>
              </div>
              <span class="section-chip" id="veCouncilChip"><i class="fas fa-gavel"></i> School admin</span>
            </div>

            <div id="veCouncilForm" class="ve-council-form">
              <div class="ve-council-row">
                <label for="veComplaintHouse">House</label>
                <select id="veComplaintHouse"></select>
              </div>
              <div class="ve-council-row">
                <label for="veComplaintPoints">Penalty</label>
                <input type="number" id="veComplaintPoints" min="10" max="100" step="5" value="30">
                <span class="ve-council-hint">10–100 credits. A missed greeting and a covered-up injustice are not the same failure.</span>
              </div>
              <textarea id="veComplaintReason" placeholder="What happened? Every member of this house will read this and ask why they paid for it."
                oninput="window.veComplaintInput()"></textarea>
              <div class="ve-council-foot">
                <span class="ve-count" id="veComplaintCount"></span>
                <button class="btn-reject" type="button" id="veComplaintSubmit" onclick="window.fileComplaint()" disabled>
                  <i class="fas fa-gavel"></i> File complaint
                </button>
              </div>
            </div>

            <div id="veComplaintHistory" class="ve-council-history"></div>
          </section>
        </section>

        <section id="teacherPanelRankings" class="teacher-panel">
          <section class="surface-card leaderboard-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Student Rankings</h3>
                  <p id="teacherRankingCaption">Top-performing learners across your current school scope, with class labels for quick context.</p>
                </div>
              </div>
              <span class="section-chip" id="teacherRankingScopeChip"><i class="fas fa-trophy"></i> Loading scope</span>
            </div>
            <div id="leaderboardList">
              <!-- Rendered via JS -->
            </div>
          </section>
        </section>
        <section id="teacherPanelBooks" class="teacher-panel">
          <section class="surface-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Book Library</h3>
                  <p>Read the currently available Imaan &amp; Akhlaq books online. Downloads are disabled to protect content.</p>
                </div>
              </div>
              <span class="section-chip" style="background:linear-gradient(135deg,#cf296d,#ea8300);color:#fff;"><i class="fas fa-lock"></i> View Only</span>
            </div>
            <div class="teacher-book-list">

              <div class="teacher-book-row" role="button" tabindex="0" onclick="openBookReader('book1', 'Imaan & Akhlaq - Book 1')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openBookReader('book1','Imaan &amp; Akhlaq - Book 1');}">
                <span class="teacher-book-num">1</span>
                <div class="teacher-book-meta">
                  <strong>Book 1</strong>
                  <span>18 Chapters &bull; 74 Pages</span>
                </div>
                <i class="fas fa-chevron-right teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row" role="button" tabindex="0" onclick="openBookReader('book2', 'Imaan & Akhlaq - Book 2')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openBookReader('book2','Imaan &amp; Akhlaq - Book 2');}">
                <span class="teacher-book-num">2</span>
                <div class="teacher-book-meta">
                  <strong>Book 2</strong>
                  <span>15 Chapters &bull; 93 Pages</span>
                </div>
                <i class="fas fa-chevron-right teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row" role="button" tabindex="0" onclick="openBookReader('book3', 'Imaan & Akhlaq - Book 3')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openBookReader('book3','Imaan &amp; Akhlaq - Book 3');}">
                <span class="teacher-book-num">3</span>
                <div class="teacher-book-meta">
                  <strong>Book 3</strong>
                  <span>15 Chapters &bull; 96 Pages</span>
                </div>
                <i class="fas fa-chevron-right teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row" role="button" tabindex="0" onclick="openBookReader('book4', 'Imaan &amp; Akhlaq - Book 4')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openBookReader('book4','Imaan &amp; Akhlaq - Book 4');}">
                <span class="teacher-book-num">4</span>
                <div class="teacher-book-meta">
                  <strong>Book 4</strong>
                  <span>13 Chapters &bull; 118 Pages</span>
                </div>
                <i class="fas fa-chevron-right teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row locked" aria-disabled="true">
                <span class="teacher-book-num">5</span>
                <div class="teacher-book-meta">
                  <strong>Book 5</strong>
                  <span>Moral Guidance &bull; Coming Soon</span>
                </div>
                <i class="fas fa-lock teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row locked" aria-disabled="true">
                <span class="teacher-book-num">6</span>
                <div class="teacher-book-meta">
                  <strong>Book 6</strong>
                  <span>Prophets History &bull; Coming Soon</span>
                </div>
                <i class="fas fa-lock teacher-book-chev"></i>
              </div>

              <div class="teacher-book-row locked" aria-disabled="true">
                <span class="teacher-book-num">7</span>
                <div class="teacher-book-meta">
                  <strong>Book 7</strong>
                  <span>Advanced Lessons &bull; Coming Soon</span>
                </div>
                <i class="fas fa-lock teacher-book-chev"></i>
              </div>
            </div>
          </section>
        </section>
        <!-- Activity sheets, for children who do the activity on paper.
             See PAPER_WORKFLOW_PLAN.md §2. The sheet is generated from
             activities.json — the same sections and questions the on-screen
             grid is built from — so a printed week and a tapped week ask the
             child exactly the same things. -->
        <section id="teacherPanelSheets" class="teacher-panel">
          <section class="surface-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Activity Sheets</h3>
                  <p>Print this week's activity for a whole class. Children fill it in by hand and give it back to you.</p>
                </div>
              </div>
            </div>

            <div class="sheet-controls">
              <label>
                <span>Chapter</span>
                <select id="sheetChapter" onchange="renderSheetPreview()"></select>
              </label>
              <label>
                <span>Class</span>
                <select id="sheetClass" onchange="renderSheetPreview()"></select>
              </label>
              <label>
                <span>Week beginning</span>
                <input type="date" id="sheetDate" onchange="renderSheetPreview()">
              </label>
            </div>

            <div class="sheet-summary" id="sheetSummary"></div>

            <div class="sheet-actions">
              <button type="button" class="btn-solid" onclick="printClassSheets()">
                <i class="fas fa-print"></i> Print sheets
              </button>
              <button type="button" class="btn-outline-light" onclick="printBlankSheet()">
                <i class="fas fa-file"></i> One blank sheet
              </button>
            </div>
          </section>

          <!-- The other half of the paper route (PAPER_WORKFLOW_PLAN.md §3-4):
               tick the sheets that came back, optionally photograph one, and
               record them in one go through recordActivityForStudent. The
               chapter, class and date above apply here too. -->
          <section class="surface-card" style="margin-top:18px;">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Record returned sheets</h3>
                  <p>Tick each child whose sheet came back. A photo of the sheet is optional. The date above is the day it is recorded for.</p>
                </div>
              </div>
            </div>

            <div class="sheet-actions" style="margin-bottom:10px; align-items:center;">
              <button type="button" class="btn-outline-light" onclick="paperTickAll(true)"><i class="fas fa-check-double"></i> Tick all</button>
              <button type="button" class="btn-outline-light" onclick="paperTickAll(false)"><i class="fas fa-eraser"></i> Clear</button>
              <label style="display:flex; align-items:center; gap:8px; font-weight:700; color:#334155;">
                <input type="checkbox" id="paperApprove" checked> Approve now (50 points each)
              </label>
            </div>

            <div id="paperRoster" class="paper-roster"></div>

            <div class="sheet-actions" style="margin-top:12px;">
              <button type="button" class="btn-solid" id="paperRecordBtn" onclick="recordPaperSheets()">
                <i class="fas fa-clipboard-check"></i> Record ticked sheets
              </button>
            </div>
            <div class="sheet-summary" id="paperRecordStatus" style="margin-top:10px;"></div>
          </section>
        </section>

        <section id="teacherPanelRegister" class="teacher-panel">
          <section class="surface-card">
            <div class="section-header">
              <div class="section-heading">
                <div>
                  <h3>Monthly Attendance Register</h3>
                  <p>Daily activity log for all your classes.</p>
                </div>
              </div>
            </div>
            <div class="register-controls">
              <input type="month" id="registerMonthFilter" onchange="window.renderRegisterTables()" />
              <button onclick="window.downloadRegisterCSV()"><i class="fas fa-download"></i> Download CSV</button>
            </div>
            <div id="registerTablesContainer">
              <!-- Rendered via JS -->
            </div>
          </section>
        </section>

      </div>
    </div>

    <!-- Filled by printClassSheets() just before window.print(), and the only
         thing the print stylesheet leaves standing. -->
    <div id="sheetPrintRoot"></div>

    <div class="mobile-bottom-actions" id="teacherMobileNav">
      <button class="mobile-action-btn" id="tmb-books" type="button" onclick="switchTeacherSection('books'); setTeacherMobActive(this)">
        <i class="fas fa-book-open"></i><span>Books</span>
      </button>
      <button class="mobile-action-btn" id="tmb-attendance" type="button" onclick="switchTeacherSection('attendance'); setTeacherMobActive(this)">
        <i class="fas fa-user-clock"></i><span>Attendance</span>
      </button>
      <button class="mobile-action-btn active" id="tmb-students" type="button" onclick="switchTeacherSection('students'); setTeacherMobActive(this)">
        <i class="fas fa-user-graduate"></i><span>Students</span>
      </button>
      <button class="mobile-action-btn" id="tmb-register" type="button" onclick="switchTeacherSection('register'); setTeacherMobActive(this)">
        <i class="fas fa-calendar-alt"></i><span>Monthly Log</span>
      </button>
      <button class="mobile-action-btn logout" type="button" onclick="window.logoutTeacher()">
        <i class="fas fa-sign-out-alt"></i><span>Logout</span>
      </button>
    </div>
  </div>
</div>

<!-- Book Reader Modal -->
<div class="book-reader-overlay" id="bookReaderOverlay" oncontextmenu="return false;" role="dialog" aria-modal="true" tabindex="-1">
  <div class="book-reader-header">
    <h3 id="bookReaderTitle">Loading Book...</h3>
    <button class="book-reader-close" onclick="closeBookReader()" title="Close"><i class="fas fa-times"></i></button>
  </div>
  <div class="book-reader-canvas-wrap" id="bookReaderCanvasWrap"></div>
  <div class="book-reader-nav">
    <button id="bookReaderPrev" onclick="bookReaderGo(-1)"><i class="fas fa-chevron-left"></i></button>
    <span id="bookReaderPageInfo">Page 1 / 1</span>
    <button id="bookReaderNext" onclick="bookReaderGo(1)"><i class="fas fa-chevron-right"></i></button>
  </div>
  <div class="book-reader-lock"><i class="fas fa-lock"></i> Download disabled &mdash; View only mode</div>
</div>

<script src="/kidba_assets/js/pdf.min.js"></script>

<script type="module">
  // Defensive shim: ensure DOM elements that legacy JS writes to always exist.
  // Some IDs (schoolNameTag, classInfo, teacherInfo) used to live in the
  // workspace bar and were removed/redesigned; the JS still references them,
  // so a missing element used to crash initDashboard with
  // "Cannot set properties of null (setting 'innerHTML')". This shim creates
  // hidden stubs for any missing IDs at boot, before scripts run.
  (function ensureLegacyDomIds() {
    var ids = ['welcomeName', 'schoolNameTag', 'classInfo', 'teacherInfo'];
    function ensure() {
      ids.forEach(function (id) {
        if (!document.getElementById(id)) {
          var s = document.createElement('span');
          s.id = id;
          s.style.display = 'none';
          (document.body || document.documentElement).appendChild(s);
        }
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensure, { once: true });
    } else {
      ensure();
    }
  })();

  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js";
  import { getAuth, connectAuthEmulator, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js";
  import { getFirestore, connectFirestoreEmulator, collection, query, where, getDocs, getDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";
  import { getFunctions, connectFunctionsEmulator, httpsCallable } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-functions.js";
  import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-storage.js";

  const firebaseConfig = ${raw(firebaseConfigJS)};

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);
  const functions = getFunctions(app);
  // Local development only. USE_EMULATORS is a build-time constant, so a
  // production build emits this block with the connect calls already dead.
  ${raw(emulatorConnectJS)}
  connectEmulators({ auth, db, functions, storage,
    connectAuthEmulator, connectFirestoreEmulator, connectFunctionsEmulator, connectStorageEmulator });


  // Value Credits are written by this callable and by nothing else. The
  // Firestore rules refuse every client write of status/points on a habit log,
  // so a mentor's approval has to come through here.
  const callReviewHabitLogs = httpsCallable(functions, 'reviewHabitLogs');

  // Module 3's two doors. Same reasoning: the rules refuse every client write
  // of status/points on an entry, and there is no client branch at all for a
  // complaint — a penalty against a whole house has to carry a record of who
  // filed it that the filer cannot revise afterwards.
  const callReviewCreditEntries = httpsCallable(functions, 'reviewCreditEntries');
  const callFileCouncilComplaint = httpsCallable(functions, 'fileCouncilComplaint');

  // CLUB_HOUSES / clubHabit come from clubData.ts — the same table the student
  // dashboard renders from, so a habit cannot be named one thing when it is
  // ticked and another when it is approved.
  ${raw(clubHelpersJS)}

  // VALUE_CATEGORIES / valueCategory come from valueEconomy.ts, for the same
  // reason: a category cannot be named one thing when a student files it and
  // another when the Council awards it.
  ${raw(valueEconomyHelpersJS)}

  const ACTIVITIES_DATA = ${raw(JSON.stringify(activitiesData))};
  
  
  window.teacherAttendanceData = [];
  window.teacherStudentMap = {};

  window.renderRegisterTables = function() {
    const container = document.getElementById('registerTablesContainer');
    if (!container) return;
    
    const esc = (str) => String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const monthInput = document.getElementById('registerMonthFilter');
    let selectedDate = new Date();
    if (monthInput && monthInput.value) {
       selectedDate = new Date(monthInput.value + '-01T00:00:00');
    } else {
       if (monthInput) {
         const y = selectedDate.getFullYear();
         const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
         monthInput.value = y + '-' + m;
       }
    }
    
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const today = new Date();
    const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());
    const currentDay = today.getDate();
    
    const classGroups = {};
    for (const uid in window.teacherStudentMap) {
      const student = window.teacherStudentMap[uid];
      let rawClass = student.class_id || student.classId || '';
      const cLabel = String(rawClass).trim() || 'Unassigned';
      if (!classGroups[cLabel]) classGroups[cLabel] = [];
      classGroups[cLabel].push(student);
    }
    
    const attMap = {};
    window.teacherAttendanceData.forEach(session => {
       const dateStr = session.sessionDate || String(session.activityStartedAt || '').slice(0, 10);
       if (dateStr.startsWith(year + '-' + String(month+1).padStart(2,'0'))) {
          if (!attMap[session.student_uid]) attMap[session.student_uid] = {};
          attMap[session.student_uid][dateStr] = true;
       }
    });

    let html = '';
    for (const classId in classGroups) {
      const students = classGroups[classId].sort((a,b) => (a.name||'').localeCompare(b.name||''));
      html += '<h4 class="register-class-title"><i class="fas fa-users" style="color:var(--teacher-pink); margin-right:8px;"></i>Class: ' + esc(classId) + '</h4>';
      html += '<div class="register-table-wrapper"><table class="register-table"><thead><tr><th class="student-name-header">Student Name</th>';
      for (let d = 1; d <= daysInMonth; d++) html += '<th>' + d + '</th>';
      html += '</tr></thead><tbody>';
      
      students.forEach(student => {
        html += '<tr><td class="student-name">' + esc(student.name || 'Unknown') + '</td>';
        for (let d = 1; d <= daysInMonth; d++) {
           const dateStr = year + '-' + String(month+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
           const isPastOrToday = !isCurrentMonth || d <= currentDay;
           const isPastMonth = year < today.getFullYear() || (year === today.getFullYear() && month < today.getMonth());
           const shouldShowCross = isPastMonth || isPastOrToday;
           const hasAttended = attMap[student.uid] && attMap[student.uid][dateStr];
           
           if (hasAttended) {
             html += '<td><i class="fas fa-check"></i></td>';
           } else if (shouldShowCross) {
             html += '<td><i class="fas fa-times"></i></td>';
           } else {
             html += '<td></td>';
           }
        }
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    
    if (Object.keys(classGroups).length === 0) {
       html = '<div class="attendance-empty"><i class="fas fa-folder-open" style="font-size:1.35rem; margin-bottom:0.5rem; color:#94a3b8;"></i><br>No students found.</div>';
    }
    container.innerHTML = html;
  };

  window.downloadRegisterCSV = function() {
    const monthInput = document.getElementById('registerMonthFilter');
    const selectedDate = monthInput && monthInput.value ? new Date(monthInput.value + '-01T00:00:00') : new Date();
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());
    const currentDay = today.getDate();
    const isPastMonth = year < today.getFullYear() || (year === today.getFullYear() && month < today.getMonth());

    let csv = 'Class,Student Name,';
    for (let d = 1; d <= daysInMonth; d++) csv += d + ',';
    csv += String.fromCharCode(10);
    
    const attMap = {};
    window.teacherAttendanceData.forEach(session => {
       const dateStr = session.sessionDate || String(session.activityStartedAt || '').slice(0, 10);
       if (dateStr.startsWith(year + '-' + String(month+1).padStart(2,'0'))) {
          if (!attMap[session.student_uid]) attMap[session.student_uid] = {};
          attMap[session.student_uid][dateStr] = true;
       }
    });

    const classGroups = {};
    for (const uid in window.teacherStudentMap) {
      const student = window.teacherStudentMap[uid];
      let rawClass = student.class_id || student.classId || '';
      const cLabel = String(rawClass).trim() || 'Unassigned';
      if (!classGroups[cLabel]) classGroups[cLabel] = [];
      classGroups[cLabel].push(student);
    }
    
    for (const classId in classGroups) {
      const students = classGroups[classId].sort((a,b) => (a.name||'').localeCompare(b.name||''));
      students.forEach(student => {
        csv += ('"' + classId.replace(/"/g, '""') + '","' + (student.name||'').replace(/"/g, '""') + '",');
        for (let d = 1; d <= daysInMonth; d++) {
           const dateStr = year + '-' + String(month+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
           const shouldShowCross = isPastMonth || (!isCurrentMonth || d <= currentDay);
           const hasAttended = attMap[student.uid] && attMap[student.uid][dateStr];
           
           if (hasAttended) csv += 'Present,';
           else if (shouldShowCross) csv += 'Absent,';
           else csv += ',';
        }
        csv += String.fromCharCode(10);
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", ('attendance_register_' + year + '_' + String(month+1).padStart(2,'0') + '.csv'));
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  let currentTeacher = null;
  let teacherSchoolId = null;
  // True only for a community school whose wall a super admin has unlocked.
  // Gates the "Share today to the wall" button — offering it to a school with
  // no wall would be a button that lands on a page telling them to wait.
  let teacherSchoolWall = false;
  // The school's students, by uid. Built once by initDashboard and kept here so
  // the club queue can put a name and a class against a habit log without
  // re-reading every student doc.
  let studentsById = {};
  let currentTeacherSection = 'overview';
  const teacherSectionTargets = {
    overview: 'teacherPanelOverview',
    students: 'teacherPanelStudents',
    reviews: 'teacherPanelReviews',
    attendance: 'teacherPanelAttendance',
    rankings: 'teacherPanelRankings',
    club: 'teacherPanelClub',
    books: 'teacherPanelBooks',
    sheets: 'teacherPanelSheets',
    register: 'teacherPanelRegister',
    absent: 'teacherPanelAbsent'
  };

  /* === Book Reader (canvas-based, no download) === */
  let bookReaderPdf = null;
  let bookReaderPage = 1;
  let bookReaderTotal = 1;
  let bookReaderTouchStartX = null;
  let bookReaderTouchDeltaX = 0;
  let bookReaderRendering = false;
  let bookReaderAnimating = false;

  function getActiveBookReaderShell() {
    const canvasWrap = document.getElementById('bookReaderCanvasWrap');
    return canvasWrap ? canvasWrap.querySelector('.book-reader-page-shell') : null;
  }

  function ensureBookReaderOverlayMounted() {
    const overlay = document.getElementById('bookReaderOverlay');
    if (overlay && overlay.parentElement !== document.body) {
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function clearBookReaderTurnStyles(element) {
    if (!element) return;
    element.style.transformOrigin = '';
    element.style.setProperty('--page-turn-direction', 'to right');
    element.style.setProperty('--page-turn-gloss', '0');
    element.style.setProperty('--page-turn-shadow', '0');
  }

  function applyBookReaderSwipePreview(deltaX) {
    const activeShell = getActiveBookReaderShell();
    if (!activeShell) return;

    const direction = deltaX < 0 ? 1 : -1;
    const progress = Math.min(1, Math.abs(deltaX) / 140);
    const angle = progress * 18;

    activeShell.style.transition = '';
    activeShell.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
    activeShell.style.setProperty('--page-turn-direction', direction > 0 ? 'to right' : 'to left');
    activeShell.style.setProperty('--page-turn-gloss', String(0.12 + (progress * 0.44)));
    activeShell.style.setProperty('--page-turn-shadow', String(0.08 + (progress * 0.28)));
    activeShell.style.transform = 'perspective(2200px) translateX(' + (deltaX * 0.16) + 'px) rotateY(' + (direction > 0 ? angle : -angle) + 'deg) scale(' + (1 - (progress * 0.012)) + ')';
    activeShell.style.opacity = String(1 - (progress * 0.14));
  }

  function resetBookReaderSwipePreview(animateBack) {
    const activeShell = getActiveBookReaderShell();
    bookReaderTouchDeltaX = 0;
    if (!activeShell) return;

    if (animateBack) {
      activeShell.style.transition = 'transform 180ms ease, opacity 180ms ease';
      activeShell.style.transform = 'perspective(2200px) translateX(0px) rotateY(0deg) scale(1)';
      activeShell.style.opacity = '1';
      clearBookReaderTurnStyles(activeShell);
      window.setTimeout(function() {
        activeShell.style.transition = '';
      }, 190);
      return;
    }

    activeShell.style.transition = '';
    activeShell.style.transform = '';
    activeShell.style.opacity = '';
    clearBookReaderTurnStyles(activeShell);
  }

  function animateBookReaderExit(element, direction) {
    if (!element || !direction) return Promise.resolve();

    bookReaderAnimating = true;

    return new Promise(function(resolve) {
      element.style.transition = 'transform 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease';
      element.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
      element.style.setProperty('--page-turn-direction', direction > 0 ? 'to right' : 'to left');
      element.style.setProperty('--page-turn-gloss', '0.56');
      element.style.setProperty('--page-turn-shadow', '0.38');

      requestAnimationFrame(function() {
        element.style.transform = 'perspective(2200px) translateX(' + (direction > 0 ? -18 : 18) + 'px) rotateY(' + (direction > 0 ? 68 : -68) + 'deg) scale(0.972)';
        element.style.opacity = '0.18';
      });

      window.setTimeout(function() {
        resolve();
      }, 225);
    });
  }

  function animateBookReaderEntry(element, direction) {
    if (!element || !direction) {
      bookReaderAnimating = false;
      if (element) clearBookReaderTurnStyles(element);
      return Promise.resolve();
    }

    bookReaderAnimating = true;

    return new Promise(function(resolve) {
      element.style.transition = 'none';
      element.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
      element.style.setProperty('--page-turn-direction', direction > 0 ? 'to right' : 'to left');
      element.style.setProperty('--page-turn-gloss', '0.56');
      element.style.setProperty('--page-turn-shadow', '0.38');
      element.style.transform = 'perspective(2200px) translateX(' + (direction > 0 ? 18 : -18) + 'px) rotateY(' + (direction > 0 ? -68 : 68) + 'deg) scale(0.972)';
      element.style.opacity = '0.18';

      requestAnimationFrame(function() {
        element.style.transition = 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 240ms ease';
        element.style.transform = 'perspective(2200px) translateX(0px) rotateY(0deg) scale(1)';
        element.style.opacity = '1';
        element.style.setProperty('--page-turn-gloss', '0');
        element.style.setProperty('--page-turn-shadow', '0');
      });

      window.setTimeout(function() {
        element.style.transition = '';
        clearBookReaderTurnStyles(element);
        bookReaderAnimating = false;
        resolve();
      }, 310);
    });
  }

  window.openBookReader = async function(bookKey, bookTitle) {
    const overlay = ensureBookReaderOverlayMounted();
    const canvasWrap = document.getElementById('bookReaderCanvasWrap');
    const titleEl = document.getElementById('bookReaderTitle');

    titleEl.textContent = bookTitle;
    canvasWrap.innerHTML = '<div id="bookReaderProgressWrap" style="color:#fff;text-align:center;padding:60px;"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>Loading book... <span id="bookReaderProgressPct">0%</span><div style="width:240px;height:6px;background:rgba(255,255,255,0.18);border-radius:3px;margin:14px auto 0;overflow:hidden;"><div id="bookReaderProgressBar" style="height:100%;width:0%;background:linear-gradient(90deg,#cf296d,#ea8300);transition:width 0.2s;"></div></div></div>';
    overlay.classList.add('active');
    overlay.focus();
    document.body.style.overflow = 'hidden';
    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = 0;
    }
    bookReaderPage = 1;
    bookReaderTouchStartX = null;
    bookReaderTouchDeltaX = 0;
    bookReaderRendering = false;
    bookReaderAnimating = false;

    try {
      // Robust pdfjs loader: try existing global, then local, then CDN fallback.
      if (typeof window.pdfjsLib === 'undefined') {
        const tryLoad = (src) => new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.onload = () => resolve(true);
          s.onerror = () => reject(new Error('script load failed: ' + src));
          document.head.appendChild(s);
        });
        try {
          await tryLoad('/kidba_assets/js/pdf.min.js');
        } catch(_) {
          await tryLoad('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js');
        }
      }
      if (typeof window.pdfjsLib === 'undefined') {
        canvasWrap.innerHTML = '<p style="color:#ff6b6b;text-align:center;padding:40px;">PDF viewer failed to load. Please check your internet connection and refresh.</p>';
        return;
      }
      // Worker: prefer local, but fall back to CDN.
      try {
        const workerProbe = await fetch('/kidba_assets/js/pdf.worker.min.js', { method: 'HEAD' });
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerProbe.ok
          ? '/kidba_assets/js/pdf.worker.min.js'
          : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      } catch(_) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      }
      // Use range/stream loading: only the bytes for current page download upfront,
      // rest streams in background. disableAutoFetch=true => no full-PDF prefetch.
      // The APK does not ship the book PDFs (scripts/apk-prune.cjs), so in
      // the app a relative /bookN.pdf finds nothing; ask the website instead.
      const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      const loadingTask = window.pdfjsLib.getDocument({
        url: (isNativeApp ? 'https://imaanakhlaq.org' : '') + '/' + bookKey + '.pdf',
        disableStream: false,
        disableRange: false,
        disableAutoFetch: true,
        rangeChunkSize: 131072
      });
      loadingTask.onProgress = function(p) {
        if (!p || !p.total) return;
        const pct = Math.min(100, Math.round((p.loaded / p.total) * 100));
        const pctEl = document.getElementById('bookReaderProgressPct');
        const barEl = document.getElementById('bookReaderProgressBar');
        if (pctEl) pctEl.textContent = pct + '%';
        if (barEl) barEl.style.width = pct + '%';
      };
      bookReaderPdf = await loadingTask.promise;
      bookReaderTotal = bookReaderPdf.numPages;
      renderBookReaderPage(0);
    } catch(e) {
      console.error('openBookReader error:', e);
      canvasWrap.innerHTML = '<p style="color:#ff6b6b;text-align:center;padding:40px;"><i class="fas fa-exclamation-triangle"></i> Could not load PDF. Make sure the book file exists on the server.</p>';
    }
  };

  async function renderBookReaderPage(direction) {
    const canvasWrap = document.getElementById('bookReaderCanvasWrap');
    if (!canvasWrap || !bookReaderPdf || bookReaderRendering || bookReaderAnimating) return false;

    bookReaderRendering = true;

    try {
      const currentShell = getActiveBookReaderShell();
      const page = await bookReaderPdf.getPage(bookReaderPage);
      const pixelRatio = window.devicePixelRatio || 1;
      // Fit the whole page in the reader: by width and by height. Book pages
      // are portrait, so fitting the width alone made a page taller than the
      // screen and a teacher only saw its top half.
      const wrapWidth = canvasWrap.clientWidth - 24;
      const wrapHeight = canvasWrap.clientHeight - 16;
      const unscaled = page.getViewport({ scale: 1 });
      const fitHeight = wrapHeight > 0 ? wrapHeight / unscaled.height : Infinity;
      const baseScale = Math.min(wrapWidth / unscaled.width, fitHeight, 1.8);
      const viewport = page.getViewport({ scale: baseScale * pixelRatio });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = (viewport.width / pixelRatio) + 'px';
      canvas.style.height = (viewport.height / pixelRatio) + 'px';
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const shell = document.createElement('div');
      shell.className = 'book-reader-page-shell';

      if (currentShell && direction) {
        await animateBookReaderExit(currentShell, direction);
      }

      canvasWrap.innerHTML = '';
      shell.appendChild(canvas);
      canvasWrap.appendChild(shell);
      await animateBookReaderEntry(shell, direction || 0);
    } catch(e) {
      canvasWrap.innerHTML = '<p style="color:#ff6b6b;">Error rendering page ' + bookReaderPage + '</p>';
      bookReaderAnimating = false;
    } finally {
      document.getElementById('bookReaderPageInfo').textContent = 'Page ' + bookReaderPage + ' / ' + bookReaderTotal;
      document.getElementById('bookReaderPrev').disabled = bookReaderPage <= 1;
      document.getElementById('bookReaderNext').disabled = bookReaderPage >= bookReaderTotal;
      canvasWrap.scrollTop = 0;
      bookReaderRendering = false;
    }

    return true;
  }

  // Refit the page when the window changes size (rotating a tablet, resizing
  // the browser, entering full screen on a projector).
  let bookReaderResizeTimer = null;
  window.addEventListener('resize', function() {
    const overlay = document.getElementById('bookReaderOverlay');
    if (!overlay || !overlay.classList.contains('active') || !bookReaderPdf) return;
    clearTimeout(bookReaderResizeTimer);
    bookReaderResizeTimer = setTimeout(function() { renderBookReaderPage(0); }, 200);
  });

  window.bookReaderGo = function(dir) {
    if (bookReaderRendering || bookReaderAnimating) return false;
    const next = bookReaderPage + dir;
    if (next < 1 || next > bookReaderTotal) return false;
    bookReaderPage = next;
    renderBookReaderPage(dir);
    return true;
  };

  window.closeBookReader = function() {
    document.getElementById('bookReaderOverlay').classList.remove('active');
    document.body.style.overflow = '';
    bookReaderTouchStartX = null;
    bookReaderTouchDeltaX = 0;
    bookReaderRendering = false;
    bookReaderAnimating = false;
    resetBookReaderSwipePreview(false);
    bookReaderPdf = null;
  };

  document.addEventListener('keydown', function(e) {
    const overlay = document.getElementById('bookReaderOverlay');
    if (!overlay || !overlay.classList.contains('active')) return;
    if (e.key === 'Escape') window.closeBookReader();
    if (bookReaderRendering || bookReaderAnimating) return;
    if (e.key === 'ArrowLeft') window.bookReaderGo(-1);
    if (e.key === 'ArrowRight') window.bookReaderGo(1);
  });

  ensureBookReaderOverlayMounted();

  const bookReaderCanvasWrap = document.getElementById('bookReaderCanvasWrap');
  if (bookReaderCanvasWrap && bookReaderCanvasWrap.dataset.swipeBound !== 'true') {
    bookReaderCanvasWrap.dataset.swipeBound = 'true';

    bookReaderCanvasWrap.addEventListener('touchstart', function(e) {
      if (!bookReaderPdf || bookReaderRendering || bookReaderAnimating || e.touches.length !== 1) return;
      bookReaderTouchStartX = e.touches[0].clientX;
      bookReaderTouchDeltaX = 0;
    }, { passive: true });

    bookReaderCanvasWrap.addEventListener('touchmove', function(e) {
      if (bookReaderTouchStartX === null || bookReaderRendering || bookReaderAnimating || e.touches.length !== 1) return;

      bookReaderTouchDeltaX = e.touches[0].clientX - bookReaderTouchStartX;
      applyBookReaderSwipePreview(bookReaderTouchDeltaX);
    }, { passive: true });

    bookReaderCanvasWrap.addEventListener('touchend', function() {
      if (bookReaderTouchStartX === null || bookReaderRendering || bookReaderAnimating) {
        bookReaderTouchStartX = null;
        return;
      }

      const deltaX = bookReaderTouchDeltaX;
      bookReaderTouchStartX = null;

      if (Math.abs(deltaX) < 55) {
        resetBookReaderSwipePreview(true);
        return;
      }

      const moved = deltaX < 0 ? window.bookReaderGo(1) : window.bookReaderGo(-1);
      if (!moved) {
        resetBookReaderSwipePreview(true);
      }
    }, { passive: true });

    bookReaderCanvasWrap.addEventListener('touchcancel', function() {
      bookReaderTouchStartX = null;
      resetBookReaderSwipePreview(true);
    }, { passive: true });
  }

  // Mobile bottom nav active state helper
  window.setTeacherMobActive = (btn) => {
    document.querySelectorAll('#teacherMobileNav .mobile-action-btn:not(.logout)').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  };

  window.switchTeacherSection = (section, options = {}) => {
    const nextSection = teacherSectionTargets[section] ? section : 'overview';
    const shouldScroll = options && typeof options === 'object' ? options.scroll !== false : true;
    currentTeacherSection = nextSection;

    document.querySelectorAll('.sidebar-nav li[data-section]').forEach((item) => {
      item.classList.toggle('active', item.dataset.section === nextSection);
    });

    document.querySelectorAll('.teacher-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === teacherSectionTargets[nextSection]);
    });

    document.querySelectorAll('.summary-card.summary-link').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.section === nextSection);
    });

    // Re-read on every open rather than caching: a mentor who just approved a
    // batch on their phone should not find it still sitting here on the laptop.
    if (nextSection === 'club') {
      window.loadClubQueue();
      window.loadValueQueue();
    }

    if (shouldScroll) {
      const activePanel = document.getElementById(teacherSectionTargets[nextSection]);
      if (activePanel) {
        window.requestAnimationFrame(function() {
          activePanel.scrollIntoView({ block: 'start', behavior: 'smooth' });
        });
      }
    }
  };

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  /**
   * A value as an argument inside an inline onclick="f(...)".
   *
   * escapeHtml alone is not enough there: the browser turns &#39; back into a
   * quote before it runs the attribute, so a quote in the value would still
   * end the string. JSON.stringify quotes it for JavaScript first, then
   * escapeHtml makes the result safe for the attribute.
   */
  function jsArg(value) {
    return escapeHtml(JSON.stringify(String(value == null ? '' : value)));
  }

  // ── Club: the mentor's habit verification queue ─────────────────────────
  //
  // Everything a student ticked and nobody has ruled on yet, for this school
  // only. Grouped by student rather than listed flat because a mentor thinks
  // in students, not in rows — and because approving a child's whole day is
  // the common case, which is the difference between this taking one minute a
  // day and taking twenty.
  //
  // The two equality filters below (school_id, status) need no composite
  // index; ordering is done in memory for the same reason.
  let clubQueue = [];

  window.loadClubQueue = async () => {
    const listEl = document.getElementById('clubQueueList');
    const chip = document.getElementById('clubQueueChip');
    if (!listEl) return;

    if (!teacherSchoolId) {
      listEl.innerHTML = '<div style="padding:2rem;background:#fee2e2;color:#991b1b;border-radius:12px;text-align:center;"><strong>School Link Missing</strong><br>Your account is not linked to a school, so there are no habits to verify.</div>';
      if (chip) chip.innerHTML = '<i class="fas fa-triangle-exclamation"></i> No school';
      return;
    }

    listEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:2rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';

    try {
      const snap = await getDocs(query(
        collection(db, 'habit_logs'),
        where('school_id', '==', teacherSchoolId),
        where('status', '==', 'pending')
      ));
      clubQueue = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error('[Club queue] Failed to load:', e);
      listEl.innerHTML = '<div style="padding:2rem;color:#b91c1c;text-align:center;">Could not load the habit queue. Please refresh.</div>';
      return;
    }

    renderClubQueue();
    await refreshClubStandings();
  };

  /**
   * The school's four house totals.
   *
   * Read by document id (scope__house — see clubHouseScoreId), so this needs
   * no index and cannot stray into another school's houses. Refreshed at the
   * end of loadClubQueue, which the review handler already calls, so the
   * totals move the moment a mentor approves a batch.
   */
  async function refreshClubStandings() {
    const el = document.getElementById('clubStandingsStrip');
    if (!el || !teacherSchoolId) return;

    try {
      const snaps = await Promise.all(CLUB_HOUSE_IDS.map((id) =>
        getDoc(doc(db, 'house_scores', clubHouseScoreId(teacherSchoolId, id)))
      ));

      const rows = CLUB_HOUSE_IDS.map((id, i) => {
        const data = snaps[i].exists() ? snaps[i].data() : null;
        return { id: id, points: data && typeof data.points === 'number' ? data.points : 0 };
      });
      // Ties keep the fixed house order rather than reshuffling per render.
      rows.sort((a, b) =>
        b.points - a.points || CLUB_HOUSE_IDS.indexOf(a.id) - CLUB_HOUSE_IDS.indexOf(b.id)
      );

      el.innerHTML = rows.map((row, i) => {
        const house = clubHouse(row.id);
        if (!house) return '';
        return '<div class="club-stand-tile">' +
          '<span class="cs-rank">#' + (i + 1) + '</span>' +
          '<span class="cs-dot" style="background:' + house.color + ';"></span>' +
          // Just "Sidq" — the tiles are narrow and the dot already says which
          // house this is.
          '<span class="cs-name">' + escapeHtml(house.name.replace('House of ', '')) + '</span>' +
          '<span class="cs-pts">' + row.points + '<em>VC</em></span>' +
        '</div>';
      }).join('');
    } catch (e) {
      console.warn('[Club] Standings unavailable:', e && e.message);
      el.innerHTML = '';
    }
  }

  function renderClubQueue() {
    const listEl = document.getElementById('clubQueueList');
    const chip = document.getElementById('clubQueueChip');
    const navCount = document.getElementById('clubNavCount');
    if (!listEl) return;

    if (navCount) navCount.textContent = clubQueue.length ? String(clubQueue.length) : '';
    if (chip) {
      chip.innerHTML = clubQueue.length
        ? '<i class="fas fa-clock"></i> ' + clubQueue.length + ' waiting'
        : '<i class="fas fa-check"></i> All clear';
    }

    if (!clubQueue.length) {
      listEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:2.5rem 1rem;"><div style="font-size:2.2rem;margin-bottom:0.5rem;">✅</div><strong style="color:#243d6b;">Nothing waiting</strong><br><span style="font-size:0.86rem;">Every habit your students ticked has been reviewed.</span></div>';
      const selectAll = document.getElementById('clubSelectAll');
      if (selectAll) selectAll.checked = false;
      updateClubSelectedCount();
      return;
    }

    const byStudent = {};
    clubQueue.forEach((log) => {
      if (!byStudent[log.student_uid]) byStudent[log.student_uid] = [];
      byStudent[log.student_uid].push(log);
    });

    // Which reflections a student has used more than once in what is waiting.
    // Computed from the text rather than the stored reflection_key, so it does
    // not depend on the value the student's client happened to save. This is a
    // reading aid only — the callable refuses to pay for a repeat regardless.
    const repeatedKeys = {};
    Object.keys(byStudent).forEach((uid) => {
      const counts = {};
      byStudent[uid].forEach((log) => {
        const key = clubReflectionKey(log.reflection_text);
        if (key) counts[key] = (counts[key] || 0) + 1;
      });
      repeatedKeys[uid] = Object.keys(counts).filter((k) => counts[k] > 1);
    });

    // Longest-waiting student first: the child whose habit has sat unverified
    // for three days is the one the queue should surface, not the newest tick.
    const groups = Object.keys(byStudent).map((uid) => {
      const logs = byStudent[uid].sort((a, b) => String(a.log_date).localeCompare(String(b.log_date)));
      return { uid: uid, logs: logs, oldest: logs[0].log_date || '' };
    }).sort((a, b) => String(a.oldest).localeCompare(String(b.oldest)));

    listEl.innerHTML = groups.map((group) => {
      const student = studentsById[group.uid] || {};
      const house = clubHouse(group.logs[0].house);
      const pill = house
        ? '<span class="club-house-pill" style="background:' + house.color + ';color:' + house.ink + ';">' + escapeHtml(house.id) + '</span>'
        : '';
      const klass = student.class_id
        ? '<span class="club-student-class">Class ' + escapeHtml(student.class_id) + '</span>'
        : '';

      const rows = group.logs.map((log) => {
        const habit = clubHabit(log.house, log.habit_id);
        // A log whose habit id nothing recognises still shows up rather than
        // vanishing — the callable will refuse to price it, and a mentor
        // seeing it is how anyone would ever find out.
        const name = habit ? habit.name : (log.habit_name || log.habit_id);
        const desc = habit ? habit.desc : 'Unrecognised habit — cannot be approved.';
        const reflection = log.reflection_text
          ? '<div class="club-log-desc" style="color:#475569;font-style:italic;">&ldquo;' + escapeHtml(log.reflection_text) + '&rdquo;</div>'
          : '<div class="club-log-desc" style="color:#b45309;">No reflection was written — this cannot be approved.</div>';
        const key = clubReflectionKey(log.reflection_text);
        const repeated = key && (repeatedKeys[group.uid] || []).indexOf(key) !== -1
          ? '<span class="club-repeat-flag"><i class="fas fa-copy"></i> Same words used more than once</span>'
          : '';
        return '<label class="club-log-row">' +
          '<input type="checkbox" class="club-log-check" value="' + escapeHtml(log.id) + '" onchange="window.updateClubSelectedCount()">' +
          '<span class="club-log-main">' +
            '<span class="club-log-name">' + escapeHtml(name) + '</span>' +
            '<div class="club-log-desc">' + escapeHtml(desc) + '</div>' +
            reflection +
            repeated +
          '</span>' +
          '<span class="club-log-date">' + escapeHtml(log.log_date || '') + '</span>' +
        '</label>';
      }).join('');

      return '<div class="club-student-group">' +
        '<div class="club-student-head">' +
          '<span class="club-student-name">' + escapeHtml(student.name || 'Student') + '</span>' +
          pill + klass +
          '<span style="margin-left:auto;font-size:0.76rem;color:#94a3b8;">' + group.logs.length + ' waiting</span>' +
        '</div>' + rows +
      '</div>';
    }).join('');

    updateClubSelectedCount();
  }

  window.toggleAllClubLogs = (checked) => {
    document.querySelectorAll('.club-log-check').forEach((box) => { box.checked = checked; });
    updateClubSelectedCount();
  };

  window.updateClubSelectedCount = () => updateClubSelectedCount();

  function updateClubSelectedCount() {
    const boxes = [...document.querySelectorAll('.club-log-check')];
    const selected = boxes.filter((b) => b.checked).length;
    const label = document.getElementById('clubSelectedCount');
    if (label) label.textContent = selected + ' selected';
    const selectAll = document.getElementById('clubSelectAll');
    if (selectAll) selectAll.checked = boxes.length > 0 && selected === boxes.length;
  }


  // ── Value Economy (module 3) — the Council's side ───────────────────────
  //
  // The habit queue above rules on daily ticks worth ten credits each. This
  // one rules on the larger acts, worth 20 to 100. The mentor does not choose
  // the amount: the category carries it, so two students who did the same
  // thing are worth the same regardless of who read the entry.

  let veQueue = [];
  /** Live prices, so the queue shows what an award will actually pay. */
  let veLivePrices = {};

  /**
   * The price list the school is actually running.
   *
   * Same fallback the callable applies: the seed in valueEconomy.ts is the
   * default and a /credit_categories document overrides it. Showing the seed
   * where an admin has edited the price would promise credits the callable
   * will not pay.
   */
  async function veLoadPrices() {
    veLivePrices = {};
    for (const c of VALUE_CATEGORIES) veLivePrices[c.id] = c.points;
    try {
      const snap = await getDocs(collection(db, 'credit_categories'));
      snap.forEach((d) => {
        const data = d.data() || {};
        if (data.is_active === false) { delete veLivePrices[d.id]; return; }
        if (typeof data.points === 'number' && data.points >= 0) veLivePrices[d.id] = Math.round(data.points);
      });
    } catch (e) {
      console.warn('[Values] Live prices unavailable, using defaults:', e && e.message);
    }
  }

  window.loadValueQueue = async () => {
    const listEl = document.getElementById('veQueueList');
    const chip = document.getElementById('veQueueChip');
    if (!listEl) return;

    if (!teacherSchoolId) {
      listEl.innerHTML = '<div style="padding:2rem;background:#fee2e2;color:#991b1b;border-radius:12px;text-align:center;"><strong>School Link Missing</strong><br>Your account is not linked to a school, so there are no entries to review.</div>';
      if (chip) chip.innerHTML = '<i class="fas fa-triangle-exclamation"></i> No school';
      return;
    }

    listEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:2rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';

    await veLoadPrices();

    try {
      const snap = await getDocs(query(
        collection(db, 'credit_entries'),
        where('school_id', '==', teacherSchoolId),
        where('status', '==', 'pending')
      ));
      veQueue = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error('[Values queue] Failed to load:', e);
      listEl.innerHTML = '<div style="padding:2rem;color:#b91c1c;text-align:center;">Could not load the value queue. Please refresh.</div>';
      return;
    }

    renderValueQueue();
    await loadComplaintHistory();
  };

  function renderValueQueue() {
    const listEl = document.getElementById('veQueueList');
    const chip = document.getElementById('veQueueChip');
    if (!listEl) return;

    if (chip) {
      chip.innerHTML = veQueue.length
        ? '<i class="fas fa-clock"></i> ' + veQueue.length + ' waiting'
        : '<i class="fas fa-check"></i> All clear';
    }

    if (!veQueue.length) {
      listEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:2rem;"><i class="fas fa-check-circle fa-2x" style="color:#16a34a;"></i><p style="margin-top:0.6rem;">No value entries are waiting.</p></div>';
      window.updateValueSelectedCount();
      return;
    }

    // Grouped by student, the way the habit queue is: a Council reads one
    // child's week together, not a chronological mix of twelve children.
    const byStudent = {};
    veQueue.forEach((entry) => {
      const key = entry.student_uid;
      if (!byStudent[key]) byStudent[key] = [];
      byStudent[key].push(entry);
    });

    listEl.innerHTML = Object.keys(byStudent).map((uid) => {
      const rows = byStudent[uid];
      const house = clubHouse(rows[0].house);
      const pill = house
        ? '<span class="club-house-pill" style="background:' + house.color + ';color:' + house.ink + ';">' + escapeHtml(house.name) + '</span>'
        : '';
      const name = rows[0].student_name || uid;

      return '<div class="club-student-group">' +
        '<div class="club-student-head">' +
          '<span class="club-student-name">' + escapeHtml(name) + '</span>' + pill +
        '</div>' +
        rows.map((entry) => {
          const cat = valueCategory(entry.category_id);
          const label = cat ? cat.name : entry.category_id;
          const price = veLivePrices[entry.category_id];
          // A category the school has retired cannot be awarded, and the
          // callable will skip it. Saying so here saves the Council a
          // confusing "1 skipped" after it has already clicked approve.
          const badge = typeof price === 'number'
            ? '<span class="ve-log-pts">' + price + ' VC</span>'
            : '<span class="ve-log-pts" style="background:#fef2f2;color:#b91c1c;">retired</span>';
          const when = String(entry.created_at || '').slice(0, 10);
          return '<label class="club-log-row">' +
            '<input type="checkbox" class="ve-entry-check" value="' + escapeHtml(entry.id) + '" onchange="window.updateValueSelectedCount()">' +
            '<span class="club-log-main">' +
              '<span class="club-log-name">' + escapeHtml(label) + '</span>' +
              '<span class="ve-log-body">' + escapeHtml(entry.description || '') + '</span>' +
            '</span>' +
            badge +
            '<span class="club-log-date">' + escapeHtml(when) + '</span>' +
          '</label>';
        }).join('') +
      '</div>';
    }).join('');

    window.updateValueSelectedCount();
  }

  window.updateValueSelectedCount = () => {
    const boxes = [...document.querySelectorAll('.ve-entry-check')];
    const picked = boxes.filter((b) => b.checked).length;
    const el = document.getElementById('veSelectedCount');
    if (el) el.textContent = picked + ' selected';
    const all = document.getElementById('veSelectAll');
    if (all) all.checked = boxes.length > 0 && picked === boxes.length;
  };

  window.toggleAllValueEntries = (checked) => {
    document.querySelectorAll('.ve-entry-check').forEach((b) => { b.checked = checked; });
    window.updateValueSelectedCount();
  };

  window.reviewSelectedValueEntries = async (decision) => {
    const ids = [...document.querySelectorAll('.ve-entry-check')]
      .filter((b) => b.checked)
      .map((b) => b.value);

    if (!ids.length) {
      alert('Tick the entries you want to review first.');
      return;
    }

    let note = '';
    if (decision === 'reject') {
      note = (prompt('Why are these being sent back? The student will read this.') || '').trim();
      if (!note) return;
    }

    if (decision === 'approve' && !confirm('Award ' + ids.length + ' entr' + (ids.length === 1 ? 'y' : 'ies') + '? The credits come from each category.')) {
      return;
    }

    try {
      const res = await callReviewCreditEntries({ entry_ids: ids, decision: decision, note: note });
      const out = (res && res.data) || {};
      const skippedList = Array.isArray(out.skipped) ? out.skipped : [];
      let message = decision === 'approve'
        ? out.reviewed + ' entr' + (out.reviewed === 1 ? 'y' : 'ies') + ' awarded. ' + (out.credits_awarded || 0) + ' Value Credits granted.'
        : out.reviewed + ' entr' + (out.reviewed === 1 ? 'y' : 'ies') + ' sent back.';

      if (skippedList.length) {
        const reasons = {
          'no-description': 'had nothing written on them',
          'already-reviewed': 'were already reviewed',
          'unknown-category': 'name a category this school no longer awards',
          'other-school': 'belong to another school',
          'not-yours': 'are not yours to review',
          'not-found': 'no longer exist'
        };
        const counts = {};
        skippedList.forEach((s) => {
          const why = (s && s.reason) || 'not-found';
          counts[why] = (counts[why] || 0) + 1;
        });
        message += '\\n\\n' + skippedList.length + ' skipped:';
        Object.keys(counts).forEach((why) => {
          message += '\\n· ' + counts[why] + ' ' + (reasons[why] || why);
        });
      }
      alert(message);
      await window.loadValueQueue();
      await refreshClubStandings();
    } catch (e) {
      console.error('[Values queue] Review failed:', e);
      alert('Could not save that review: ' + (e && e.message ? e.message : 'unknown error'));
    }
  };

  // ── The Values Council's complaint ──────────────────────────────────────

  /**
   * Set the complaint panel up for whoever is signed in.
   *
   * Only a school admin may fine a house. A mentor sees the panel, disabled,
   * with the reason — hiding it would leave them hunting for a feature the
   * concept says exists, and the callable would refuse them anyway.
   */
  function initComplaintPanel() {
    const select = document.getElementById('veComplaintHouse');
    const form = document.getElementById('veCouncilForm');
    const chip = document.getElementById('veCouncilChip');
    if (!select || !form) return;

    select.innerHTML = CLUB_HOUSE_IDS.map((id) => {
      const house = clubHouse(id);
      return '<option value="' + id + '">' + escapeHtml(house ? house.name : id) + '</option>';
    }).join('');

    const role = (currentTeacher && currentTeacher.role) || '';
    const mayFile = role === 'school_admin' || role === 'super_admin';
    form.classList.toggle('is-locked', !mayFile);
    if (chip) {
      chip.innerHTML = mayFile
        ? '<i class="fas fa-gavel"></i> You sit on the Council'
        : '<i class="fas fa-lock"></i> School admin only';
    }
  }

  window.veComplaintInput = () => {
    const box = document.getElementById('veComplaintReason');
    const count = document.getElementById('veComplaintCount');
    const submit = document.getElementById('veComplaintSubmit');
    if (!box) return;
    const written = box.value.trim().length;
    const ok = written >= VALUE_COMPLAINT_REASON_MIN;
    if (count) {
      count.textContent = ok
        ? 'Ready to file'
        : written + ' / ' + VALUE_COMPLAINT_REASON_MIN + ' characters';
      count.classList.toggle('is-ok', ok);
    }
    if (submit) submit.disabled = !ok;
  };

  window.fileComplaint = async () => {
    const house = (document.getElementById('veComplaintHouse') || {}).value;
    const box = document.getElementById('veComplaintReason');
    const pointsEl = document.getElementById('veComplaintPoints');
    if (!house || !box || !pointsEl) return;

    const reason = box.value.trim();
    if (reason.length < VALUE_COMPLAINT_REASON_MIN) return;

    const points = Number(pointsEl.value);
    if (!Number.isFinite(points) || points < VALUE_COMPLAINT_MIN_POINTS || points > VALUE_COMPLAINT_MAX_POINTS) {
      alert('A penalty must be between ' + VALUE_COMPLAINT_MIN_POINTS + ' and ' + VALUE_COMPLAINT_MAX_POINTS + ' credits.');
      return;
    }

    const houseName = (clubHouse(house) || {}).name || house;
    // Spelled out because it is not undoable from here and every member of
    // that house will see it.
    if (!confirm('Take ' + points + ' credits from ' + houseName + '?\\n\\nEvery member of the house will see this complaint and the reason.')) {
      return;
    }

    const submit = document.getElementById('veComplaintSubmit');
    if (submit) submit.disabled = true;

    try {
      const res = await callFileCouncilComplaint({ house: house, reason: reason, points: Math.round(points) });
      const out = (res && res.data) || {};
      let message = houseName + ' has been fined ' + out.points_requested + ' credits.';
      if (out.points_deducted !== out.points_requested) {
        // The house did not have that much to give. Saying so prevents the
        // Council from thinking the penalty failed and filing it twice.
        message += '\\n\\nThe house only had ' + out.points_deducted + ' credits, so that is what came off. A house is never taken below zero.';
      }
      alert(message);
      box.value = '';
      window.veComplaintInput();
      await refreshClubStandings();
      await loadComplaintHistory();
    } catch (e) {
      console.error('[Council] Could not file that complaint:', e);
      alert('Could not file that complaint: ' + (e && e.message ? e.message : 'unknown error'));
      if (submit) submit.disabled = false;
    }
  };

  async function loadComplaintHistory() {
    const el = document.getElementById('veComplaintHistory');
    if (!el || !teacherSchoolId) return;

    try {
      const snap = await getDocs(query(
        collection(db, 'council_complaints'),
        where('school_id', '==', teacherSchoolId)
      ));
      const rows = snap.docs.map((d) => d.data());
      rows.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

      if (!rows.length) { el.innerHTML = ''; return; }

      el.innerHTML = '<h4 style="margin:0 0 0.5rem;font-size:0.95rem;color:#243d6b;">Recent rulings</h4>' +
        rows.slice(0, 8).map((row) => {
          const house = clubHouse(row.house);
          const name = house ? house.name : row.house;
          const when = String(row.created_at || '').slice(0, 10);
          return '<div class="ve-council-entry">' +
            '<div class="ve-council-entry-head">' +
              '<span>' + escapeHtml(name) + '</span>' +
              '<span>' + escapeHtml(when) + '</span>' +
              '<span>&minus;' + (row.points_deducted || 0) + ' VC</span>' +
            '</div>' +
            escapeHtml(row.reason || '') +
          '</div>';
        }).join('');
    } catch (e) {
      console.warn('[Council] History unavailable:', e && e.message);
      el.innerHTML = '';
    }
  }

  window.reviewSelectedClubLogs = async (decision) => {
    const ids = [...document.querySelectorAll('.club-log-check')]
      .filter((b) => b.checked)
      .map((b) => b.value);

    if (!ids.length) {
      alert('Tick the habits you want to review first.');
      return;
    }

    let note = '';
    if (decision === 'reject') {
      // The student has to know what to fix — the same rule the chapter
      // review already enforces before work goes back.
      note = (prompt('Why are these being sent back? The student will read this.') || '').trim();
      if (!note) return;
    }

    if (decision === 'approve' && !confirm('Approve ' + ids.length + ' habit' + (ids.length === 1 ? '' : 's') + ' and award the credits?')) {
      return;
    }

    try {
      const res = await callReviewHabitLogs({ log_ids: ids, decision: decision, note: note });
      const out = (res && res.data) || {};
      const skippedList = Array.isArray(out.skipped) ? out.skipped : [];
      let message = decision === 'approve'
        ? out.reviewed + ' habit(s) approved. ' + (out.credits_awarded || 0) + ' Value Credits awarded.'
        : out.reviewed + ' habit(s) sent back.';

      // Spelled out rather than counted: "3 were skipped" leaves a mentor
      // guessing, and the two reasons that matter most — a missing reflection
      // and a reused one — are things they need to act on.
      if (skippedList.length) {
        const reasons = {
          'duplicate-reflection': 'used the same words as another habit',
          'no-reflection': 'had no reflection written',
          'already-reviewed': 'were already reviewed',
          'unknown-habit': 'are not a habit this club recognises',
          'other-school': 'belong to another school',
          'not-yours': 'are not yours to review',
          'not-found': 'no longer exist'
        };
        const counts = {};
        skippedList.forEach((s) => {
          const why = (s && s.reason) || 'not-found';
          counts[why] = (counts[why] || 0) + 1;
        });
        message += '\\n\\n' + skippedList.length + ' skipped:';
        Object.keys(counts).forEach((why) => {
          message += '\\n· ' + counts[why] + ' ' + (reasons[why] || why);
        });
      }
      alert(message);
      await window.loadClubQueue();
    } catch (e) {
      console.error('[Club queue] Review failed:', e);
      alert('Could not save that review: ' + (e && e.message ? e.message : 'unknown error'));
    }
  };

  function normalizeGameState(state) {
    const nextState = state && typeof state === 'object' ? { ...state } : {};
    if (!Array.isArray(nextState.completed)) nextState.completed = [];
    if (!Array.isArray(nextState.parent_approved)) nextState.parent_approved = [];
    if (!Array.isArray(nextState.teacher_approved)) nextState.teacher_approved = [];
    if (typeof nextState.points !== 'number') {
      nextState.points = typeof nextState.totalPoints === 'number' ? nextState.totalPoints : 50;
    }
    if (typeof nextState.unlockedCount !== 'number' || nextState.unlockedCount < 1) {
      nextState.unlockedCount = 1;
    }
    return nextState;
  }

  function getReviewTimestamp(reviewLike) {
    const value = reviewLike && (reviewLike.parentApprovedAt || reviewLike.submittedAt || reviewLike.updatedAt || reviewLike.activityCompletedAt || reviewLike.activityStartedAt);
    const timestamp = new Date(value || 0).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  function buildPendingReviewQueue(studentMap, submissionDocs) {
    const submissionByKey = {};
    const pendingByKey = {};

    submissionDocs.forEach((submission) => {
      if (!submission || !submission.student_uid || !submission.chapter_id || !studentMap[submission.student_uid]) return;

      const key = submission.student_uid + '::' + submission.chapter_id;
      const existingSubmission = submissionByKey[key];
      if (!existingSubmission || getReviewTimestamp(submission) >= getReviewTimestamp(existingSubmission)) {
        submissionByKey[key] = submission;
      }
    });

    Object.keys(submissionByKey).forEach((key) => {
      const submission = submissionByKey[key];
      const student = studentMap[submission.student_uid];
      const state = normalizeGameState(student.game_state);
      const isTeacherApproved = state.teacher_approved.includes(submission.chapter_id) || submission.reviewStatus === 'teacher_approved' || !!submission.teacherApprovedAt;
      const hasStudentSubmission = !!(submission.submittedAt || submission.activityCompletedAt || submission.discussionText || submission.gridState);

      if (!hasStudentSubmission || isTeacherApproved) return;

      // Submitted work is reviewable, full stop. This used to be gated behind
      // a parent sign-off (parent_approved / parentApprovedAt / a non-empty
      // parent note), which left real submissions sitting in the queue marked
      // "Waiting for Parent" with approval disabled. Dropping the gate also
      // frees the ones already stranded there, so no data migration is needed.
      pendingByKey[key] = {
        subId: submission.id,
        studentUid: submission.student_uid,
        studentName: student.name,
        chapId: submission.chapter_id,
        answer: submission.discussionText || 'No written answer provided.',
        grid: submission.gridState || null,
        parents: submission.parentNotes || [],
        teacherNotes: submission.teacherNotes || '',
        source: submission.source || '',
        scanPath: submission.scan_path || '',
        isSubmissionMissing: false,
        canTeacherApprove: true,
        statusLabel: 'Teacher Review Pending',
        statusClass: 'bg-warning text-dark',
        blockedReason: '',
        updatedAt: getReviewTimestamp(submission)
      };
    });

    // Safety net for chapters the student's own state says are finished but
    // which have no submission doc behind them. This used to walk
    // parent_approved; nothing is added to that list any more, so it now walks
    // completed — a superset that still catches every legacy entry.
    Object.values(studentMap).forEach((student) => {
      const state = normalizeGameState(student.game_state);
      state.completed.forEach((chapterId) => {
        const key = student.uid + '::' + chapterId;
        if (state.teacher_approved.includes(chapterId) || pendingByKey[key]) return;

        const submission = submissionByKey[key] || null;
        pendingByKey[key] = {
          subId: submission ? submission.id : student.uid + '_' + chapterId,
          studentUid: student.uid,
          studentName: student.name,
          chapId: chapterId,
          answer: submission && submission.discussionText ? submission.discussionText : 'Submission details are missing for this chapter. Ask the student to reopen the activity if this review looks empty.',
          grid: submission ? submission.gridState || null : null,
          parents: submission ? submission.parentNotes || [] : [],
          teacherNotes: submission ? submission.teacherNotes || '' : '',
          source: submission ? submission.source || '' : '',
          scanPath: submission ? submission.scan_path || '' : '',
          isSubmissionMissing: !submission,
          canTeacherApprove: !!submission,
          statusLabel: submission ? 'Teacher Review Pending' : 'Submission Missing',
          statusClass: submission ? 'bg-warning text-dark' : 'bg-danger',
          blockedReason: submission ? '' : 'The student state shows this chapter finished, but the saved activity sheet is missing. Ask the student to reopen and resubmit this chapter.',
          updatedAt: submission ? getReviewTimestamp(submission) : 0
        };
      });
    });

    return Object.values(pendingByKey).sort((left, right) => right.updatedAt - left.updatedAt);
  }

  function formatClockTime(isoString) {
    if (!isoString) return 'No time recorded';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'No time recorded';
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  /**
   * Show the wall link only where the wall exists: a community school with an
   * unlocked wall, on the web.
   *
   * The APK check is not redundant with the wall page's own redirect. The SSG
   * build renders /school-wall into dist/ and Capacitor copies dist/ wholesale,
   * so the page ships in the app either way — the page bounces out of it, and
   * this keeps the app from advertising a link that would bounce.
   */
  function refreshWallNav() {
    const link = document.getElementById('teacherNavWall');
    if (!link) return;
    const inApp = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' &&
                     window.Capacitor.isNativePlatform());
    link.classList.toggle('d-none', !teacherSchoolWall || inApp);
  }

  /**
   * Hand today's session to the wall composer.
   *
   * Passed through sessionStorage rather than the URL. The draft carries a
   * list of student ids — putting those in a query string would write
   * children's identifiers into browser history, the address bar and any
   * Referer header the next page sends, for no benefit at all.
   *
   * Only the description, the date and the tags travel. The photographs are
   * still the teacher's to add, because an activity sheet holds a grid and a
   * paragraph — there was never a photo in it to carry over.
   */
  window.shareDayToWall = () => {
    const draft = window.wallDayDraft;
    if (!draft || !draft.tagged || !draft.tagged.length) {
      alert('Nobody has opened an activity today yet, so there is nothing to share.');
      return;
    }
    try {
      sessionStorage.setItem('wall_draft', JSON.stringify(draft));
    } catch (e) {
      // Private browsing, or a full quota. The composer still opens; the
      // teacher just fills it in themselves.
      console.warn('Could not stash the wall draft:', e);
    }
    window.location.href = '/school-wall';
  };

  // -------------------------------------------------------------------------
  // Activity sheets — the paper route
  //
  // A community school's students are roster-only: no login, no phone, no way
  // to fill the activity on screen. They fill it on paper instead, which means
  // the paper has to ask exactly what the screen asks — so the sheet is built
  // from activities.json, the same source generateGridHtml() reads.
  //
  // See PAPER_WORKFLOW_PLAN.md §2.
  // -------------------------------------------------------------------------

  const SHEET_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  /** Every chapter across every book, flattened, in reading order. */
  function allChapters() {
    const out = [];
    Object.keys(ACTIVITIES_DATA).forEach((bookId) => {
      const book = ACTIVITIES_DATA[bookId];
      if (!book || !book.chapters) return;
      Object.values(book.chapters).forEach((chapter) => {
        if (chapter && chapter.id && chapter.sections) {
          out.push({ book_id: bookId, book_title: book.title || bookId, chapter: chapter });
        }
      });
    });
    return out;
  }

  /** Classes this teacher's roster actually contains, not a fixed 1-10 list. */
  function sheetClassOptions() {
    const names = new Set();
    Object.values(studentsById || {}).forEach((s) => {
      if (s && s.class_id) String(s.class_id).split(',').forEach((c) => {
        const name = c.trim();
        if (name) names.add(name);
      });
    });
    return Array.from(names).sort();
  }

  function studentsInClass(className) {
    return Object.values(studentsById || {})
      .filter((s) => !className || String(s.class_id || '').split(',').map((c) => c.trim()).includes(className))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  }

  window.initSheetControls = () => {
    const chapterSel = document.getElementById('sheetChapter');
    const classSel = document.getElementById('sheetClass');
    const dateInput = document.getElementById('sheetDate');
    if (!chapterSel || !classSel || !dateInput) return;

    const keepChapter = chapterSel.value;
    chapterSel.innerHTML = allChapters().map((row) =>
      '<option value="' + escapeHtml(row.chapter.id) + '">' +
      escapeHtml(row.book_title + ' — ' + row.chapter.title) + '</option>'
    ).join('');
    if (keepChapter) chapterSel.value = keepChapter;

    const keepClass = classSel.value;
    const classes = sheetClassOptions();
    classSel.innerHTML = '<option value="">All classes</option>' +
      classes.map((c) => '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>').join('');
    if (keepClass) classSel.value = keepClass;

    if (!dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);

    renderSheetPreview();
  };

  window.renderSheetPreview = () => {
    const summary = document.getElementById('sheetSummary');
    if (!summary) return;

    const chapterId = document.getElementById('sheetChapter').value;
    const className = document.getElementById('sheetClass').value;
    const row = allChapters().find((r) => r.chapter.id === chapterId);
    const students = studentsInClass(className);

    if (!row) {
      summary.innerHTML = 'Choose a chapter to print.';
      return;
    }

    if (typeof window.renderPaperRoster === 'function') window.renderPaperRoster();

    const questions = row.chapter.sections.reduce((n, s) => n + (s.questions || []).length, 0);
    summary.innerHTML =
      '<b>' + students.length + '</b> sheet' + (students.length === 1 ? '' : 's') +
      ' — one per child in ' + escapeHtml(className || 'every class') + '.<br>' +
      escapeHtml(row.chapter.title) + ': <b>' + questions + '</b> questions across ' +
      row.chapter.sections.length + ' sections, seven days each.';
  };

  /**
   * One child's sheet.
   *
   * First name and class only — never the full name. A stack of these leaves
   * the classroom in a child's bag, and the wall follows the same rule for
   * the same reason.
   */
  function sheetHtml(row, student, weekOf) {
    const chapter = row.chapter;
    // Double backslash: this script lives inside a template literal, where a
    // lone \s is swallowed and the regex silently becomes /s+/ — which would
    // split a child's name on the letter s.
    const firstName = String((student && student.name) || '').trim().split(/\\s+/)[0] || '';

    let body = '';
    chapter.sections.forEach((section) => {
      body += '<tr class="sec"><td colspan="8">' + escapeHtml(section.heading) + '</td></tr>';
      (section.questions || []).forEach((q) => {
        body += '<tr><td class="q">' + escapeHtml(q) + '</td>' +
          SHEET_DAYS.map(() => '<td class="psheet-box"></td>').join('') + '</tr>';
      });
    });

    return '<div class="psheet">' +
      '<div class="psheet-head">' +
        '<div>' +
          '<div class="psheet-school">' + escapeHtml((currentTeacher && currentTeacher.school_name) || '') + '</div>' +
          '<h2 class="psheet-title">' + escapeHtml(chapter.title) + '</h2>' +
        '</div>' +
        '<div class="psheet-who">' +
          (student
            ? '<strong>' + escapeHtml(firstName) + '</strong>' + escapeHtml(student.class_id || '')
            : '<strong>Name: ______________</strong>Class: __________') +
        '</div>' +
      '</div>' +

      '<table class="psheet-table"><thead><tr><th class="q">Activity</th>' +
        SHEET_DAYS.map((d) => '<th>' + d + '</th>').join('') +
      '</tr></thead><tbody>' + body + '</tbody></table>' +

      '<div class="psheet-disc">' +
        '<b>' + escapeHtml(chapter.discussionQuestion || 'What did you learn this week?') + '</b>' +
        '<div class="psheet-line"></div><div class="psheet-line"></div>' +
        '<div class="psheet-line"></div><div class="psheet-line"></div>' +
      '</div>' +

      '<div class="psheet-foot">' +
        '<span>Week beginning ' + escapeHtml(weekOf) + '</span>' +
        '<span>Imaan &amp; Akhlaq</span>' +
      '</div>' +
    '</div>';
  }

  function printRoot(html) {
    const root = document.getElementById('sheetPrintRoot');
    if (!root) return;
    root.innerHTML = html;
    // setTimeout and not requestAnimationFrame: rAF never fires in a tab the
    // browser is not compositing, so the dialog would simply never open with
    // nothing on screen to say why.
    setTimeout(() => window.print(), 60);
  }

  window.printClassSheets = () => {
    const chapterId = document.getElementById('sheetChapter').value;
    const className = document.getElementById('sheetClass').value;
    const weekOf = document.getElementById('sheetDate').value || new Date().toISOString().slice(0, 10);

    const row = allChapters().find((r) => r.chapter.id === chapterId);
    if (!row) return alert('Choose a chapter first.');

    const students = studentsInClass(className);
    if (!students.length) {
      return alert('There are no students in that class yet. Ask your school admin to import the roster.');
    }
    // A whole school at once is usually a misclick, and it is three hundred
    // pages if it is not.
    if (students.length > 60 &&
        !confirm('This will print ' + students.length + ' pages. Continue?')) return;

    printRoot(students.map((s) => sheetHtml(row, s, weekOf)).join(''));
  };

  window.printBlankSheet = () => {
    const chapterId = document.getElementById('sheetChapter').value;
    const weekOf = document.getElementById('sheetDate').value || new Date().toISOString().slice(0, 10);
    const row = allChapters().find((r) => r.chapter.id === chapterId);
    if (!row) return alert('Choose a chapter first.');
    printRoot(sheetHtml(row, null, weekOf));
  };

  // -------------------------------------------------------------------------
  // Record returned sheets — PAPER_WORKFLOW_PLAN.md §3-4
  // -------------------------------------------------------------------------

  const callRecordActivity = httpsCallable(functions, 'recordActivityForStudent');
  let paperSubmissionsById = {};
  const paperPicked = new Map();   // student uid -> { ticked, file }

  function paperStatusOf(studentUid, chapterId) {
    const sub = paperSubmissionsById[studentUid + '_' + chapterId];
    if (!sub) return { cls: 'none', label: 'Not recorded' };
    if (sub.reviewStatus === 'teacher_approved') return { cls: 'approved', label: 'Approved' + (sub.source === 'paper' ? ' · paper' : '') };
    if (sub.reviewStatus === 'needs_redo') return { cls: 'none', label: 'Sent back' };
    return { cls: 'recorded', label: sub.source === 'paper' ? 'Recorded' : 'Submitted online' };
  }

  window.renderPaperRoster = () => {
    const host = document.getElementById('paperRoster');
    if (!host) return;
    const chapterId = (document.getElementById('sheetChapter') || {}).value || '';
    const className = (document.getElementById('sheetClass') || {}).value || '';
    const students = studentsInClass(className);
    if (!chapterId) { host.innerHTML = '<div class="sheet-summary">Choose a chapter above.</div>'; return; }
    if (!students.length) { host.innerHTML = '<div class="sheet-summary">No students in that class yet.</div>'; return; }

    host.innerHTML = students.map((s) => {
      const st = paperStatusOf(s.uid, chapterId);
      const pick = paperPicked.get(s.uid) || {};
      const sub = paperSubmissionsById[s.uid + '_' + chapterId];
      return '<div class="paper-row' + (pick.ticked ? ' is-ticked' : '') + '" data-uid="' + escapeHtml(s.uid) + '">' +
        '<input type="checkbox" aria-label="Sheet came back" ' + (pick.ticked ? 'checked' : '') + ' onchange="paperTick(this)">' +
        '<div><div class="pr-name">' + escapeHtml(s.name || 'Student') + '</div>' +
          '<div class="pr-class">' + escapeHtml(s.class_id ? 'Class ' + s.class_id : '') + (s.roll_no ? ' · Roll ' + escapeHtml(s.roll_no) : '') + '</div></div>' +
        '<label class="pr-photo' + (pick.file ? ' has-file' : '') + '"><i class="fas fa-camera"></i> ' + (pick.file ? 'Photo added' : 'Add photo') +
          '<input type="file" accept="image/*" capture="environment" onchange="paperPhoto(this)"></label>' +
        '<span class="pr-status ' + st.cls + '">' + escapeHtml(st.label) + '</span>' +
        '<input class="pr-answer" type="text" maxlength="500" placeholder="Their discussion answer (optional)" value="' + escapeHtml((pick.answer != null ? pick.answer : (sub && sub.discussionText) || '')) + '" oninput="paperAnswer(this)">' +
      '</div>';
    }).join('');
  };

  function paperRowUid(el) {
    const row = el.closest('.paper-row');
    return row ? row.dataset.uid : '';
  }

  window.paperTick = (box) => {
    const uid = paperRowUid(box);
    const pick = paperPicked.get(uid) || {};
    pick.ticked = box.checked;
    paperPicked.set(uid, pick);
    box.closest('.paper-row').classList.toggle('is-ticked', box.checked);
  };

  window.paperAnswer = (input) => {
    const uid = paperRowUid(input);
    const pick = paperPicked.get(uid) || {};
    pick.answer = input.value;
    paperPicked.set(uid, pick);
  };

  window.paperPhoto = (input) => {
    const uid = paperRowUid(input);
    const file = input.files && input.files[0];
    if (!file) return;
    if (String(file.type || '').indexOf('image/') !== 0) return alert('Choose a photo of the sheet.');
    const pick = paperPicked.get(uid) || {};
    pick.file = file;
    pick.ticked = true;     // a photo of a sheet means the sheet came back
    paperPicked.set(uid, pick);
    window.renderPaperRoster();
  };

  window.paperTickAll = (on) => {
    const className = (document.getElementById('sheetClass') || {}).value || '';
    studentsInClass(className).forEach((s) => {
      const pick = paperPicked.get(s.uid) || {};
      pick.ticked = on;
      paperPicked.set(s.uid, pick);
    });
    window.renderPaperRoster();
  };

  /** Phone photos are 4-12 MB; a sheet reads fine at 1600px JPEG. */
  function compressSheetPhoto(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  window.recordPaperSheets = async () => {
    const chapterId = (document.getElementById('sheetChapter') || {}).value || '';
    const row = allChapters().find((r) => r.chapter.id === chapterId);
    if (!row) return alert('Choose a chapter first.');
    const sessionDate = (document.getElementById('sheetDate') || {}).value || new Date().toISOString().slice(0, 10);
    const approve = !!(document.getElementById('paperApprove') || {}).checked;
    const className = (document.getElementById('sheetClass') || {}).value || '';
    const ticked = studentsInClass(className).filter((s) => (paperPicked.get(s.uid) || {}).ticked);
    if (!ticked.length) return alert('Tick the children whose sheets came back.');

    const btn = document.getElementById('paperRecordBtn');
    const status = document.getElementById('paperRecordStatus');
    btn.disabled = true;
    const say = (msg) => { if (status) status.innerHTML = msg; };

    try {
      // Photos first, into this teacher's own staging tray (storage.rules
      // paper_staging); the callable moves each one next to its submission.
      const rows = [];
      let n = 0;
      for (const s of ticked) {
        const pick = paperPicked.get(s.uid) || {};
        const entry = { student_uid: s.uid };
        if (typeof pick.answer === 'string' && pick.answer.trim()) entry.discussion_text = pick.answer.trim();
        if (pick.file) {
          n++;
          say('Uploading sheet photo ' + n + '…');
          const blob = await compressSheetPhoto(pick.file);
          const path = 'paper_staging/' + teacherSchoolId + '/' + currentTeacher.uid + '/' + Date.now() + '-' + s.uid + '.jpg';
          await uploadBytes(ref(storage, path), blob, { contentType: 'image/jpeg' });
          entry.scan_path = path;
        }
        rows.push(entry);
      }

      let recorded = 0;
      let points = 0;
      for (let i = 0; i < rows.length; i += 60) {
        say('Recording ' + Math.min(i + 60, rows.length) + ' of ' + rows.length + '…');
        const res = (await callRecordActivity({
          book_id: row.book_id, chapter_id: chapterId, session_date: sessionDate,
          approve: approve, students: rows.slice(i, i + 60)
        })).data || {};
        (res.recorded || []).forEach((r) => {
          recorded++;
          points += r.points_awarded || 0;
          paperSubmissionsById[r.submission_id] = Object.assign({}, paperSubmissionsById[r.submission_id] || {}, {
            reviewStatus: r.review_status, source: 'paper', scan_path: r.scan_path
          });
        });
      }

      paperPicked.clear();
      say('<b>' + recorded + '</b> sheet' + (recorded === 1 ? '' : 's') + ' recorded' +
        (approve ? ', <b>' + points + '</b> points awarded.' : '. They are waiting in Reviews for approval.'));
      window.renderPaperRoster();
      initDashboard();   // reviews, rankings and the register read the new rows
    } catch (err) {
      console.error('Recording sheets failed', err);
      say('<span style="color:#b91c1c;">Could not record the sheets: ' + escapeHtml((err && err.message) || 'unknown error') + '</span>');
    } finally {
      btn.disabled = false;
    }
  };

  function formatAttendanceDate(dateKey) {
    if (!dateKey) return 'Today';
    const date = new Date(dateKey + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return 'Today';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function formatDuration(seconds) {
    if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds <= 0) return 'In progress';
    if (seconds < 60) return seconds + ' sec';

    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return minutes + ' min';

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes ? hours + 'h ' + remainingMinutes + 'm' : hours + 'h';
  }

  function getClassLabel(classId) {
    const value = String(classId || '').trim();
    return value || 'No class assigned';
  }

  function getClassScopeMeta(leaderboardData) {
    const uniqueClasses = [...new Set((leaderboardData || []).map((student) => getClassLabel(student.classId)))];

    if (!uniqueClasses.length) {
      return {
        chipText: 'No classes yet',
        workspaceText: 'No students linked to this school yet.',
        rosterText: 'Students will appear here with class / section labels after they join the school.',
        rankingText: 'No ranking data yet'
      };
    }

    if (uniqueClasses.length === 1) {
      const classLabel = uniqueClasses[0];
      return {
        chipText: 'Class / Section: ' + classLabel,
        workspaceText: 'Class / Section in view: ' + classLabel,
        rosterText: 'Browse learners in ' + classLabel + ' with progress, review status and the latest activity update.',
        rankingText: 'Single class ranking'
      };
    }

    const classPreview = uniqueClasses.slice(0, 3).join(', ');
    const extraClasses = uniqueClasses.length - 3;
    const previewText = extraClasses > 0 ? classPreview + ' +' + extraClasses + ' more' : classPreview;

    return {
      chipText: uniqueClasses.length + ' classes visible',
      workspaceText: 'School-wide teacher view | ' + uniqueClasses.length + ' classes visible',
      rosterText: 'Browse learners across ' + uniqueClasses.length + ' classes. Current classes: ' + previewText + '.',
      rankingText: 'School-wide ranking'
    };
  }

  function getAttendanceStatusMeta(session) {
    if (session.activityCompletedAt || session.status === 'completed') {
      return { className: 'completed', label: 'Completed', icon: 'fa-check-double' };
    }

    if (session.status === 'revisit') {
      return { className: 'revisit', label: 'Opened Again', icon: 'fa-rotate-right' };
    }

    return { className: 'started', label: 'Started', icon: 'fa-right-to-bracket' };
  }

  function renderAttendancePanel(attendanceDocs, studentMap) {
    const attendanceListEl = document.getElementById('attendanceList');
    const attendanceCountEl = document.getElementById('teacherAttendanceCount');
    const attendanceDateBadgeEl = document.getElementById('attendanceDateBadge');
    const todayKey = new Date().toISOString().slice(0, 10);

    if (attendanceDateBadgeEl) {
      attendanceDateBadgeEl.innerHTML = '<i class="fas fa-calendar-day"></i> ' + formatAttendanceDate(todayKey);
    }

    const todaysAttendance = attendanceDocs
      .filter((session) => {
        const sessionKey = session.sessionDate || String(session.activityStartedAt || '').slice(0, 10);
        return sessionKey === todayKey && studentMap[session.student_uid];
      })
      .sort((a, b) => new Date(b.activityStartedAt || b.lastUpdatedAt || 0) - new Date(a.activityStartedAt || a.lastUpdatedAt || 0));

    const uniqueStudents = new Set(todaysAttendance.map((session) => session.student_uid));
    if (attendanceCountEl) {
      attendanceCountEl.textContent = String(uniqueStudents.size);
    }

    if (!attendanceListEl) return;

    let attendanceHtml = '';
    todaysAttendance.forEach((session) => {
      const statusMeta = getAttendanceStatusMeta(session);
      const studentName = session.student_name || (studentMap[session.student_uid] && studentMap[session.student_uid].name) || 'Student';
      const chapterTitle = session.chapter_title || getChapterTitle(session.chapter_id);
      const startedLabel = formatClockTime(session.activityStartedAt || session.lastUpdatedAt || session.activityCompletedAt);
      const durationLabel = formatDuration(session.activityDurationSeconds);

      attendanceHtml +=
        '<div class="attendance-item">' +
          '<div class="attendance-stamp"><i class="fas fa-clock"></i></div>' +
          '<div class="attendance-copy">' +
            '<strong>' + escapeHtml(studentName) + '</strong>' +
            '<span>' + escapeHtml(chapterTitle) + '</span>' +
            '<div class="attendance-meta">' +
              '<span class="attendance-pill ' + statusMeta.className + '"><i class="fas ' + statusMeta.icon + '"></i> ' + escapeHtml(statusMeta.label) + '</span>' +
              '<span class="attendance-pill time"><i class="fas fa-right-to-bracket"></i> ' + escapeHtml(startedLabel) + '</span>' +
              '<span class="attendance-pill duration"><i class="fas fa-stopwatch"></i> ' + escapeHtml(durationLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';
    });

    attendanceListEl.innerHTML = attendanceHtml ||
      '<div class="attendance-empty">No student activity attendance has been logged today.</div>';

    // What "Share today" will carry across. Built from the same list that was
    // just drawn, so what the teacher sees on screen is exactly what the post
    // will say — no second query that could disagree with it.
    const chapters = [];
    const seenChapters = new Set();
    const attendees = [];
    const seenAttendees = new Set();
    todaysAttendance.forEach((session) => {
      const title = session.chapter_title || getChapterTitle(session.chapter_id);
      if (title && !seenChapters.has(title)) { seenChapters.add(title); chapters.push(title); }
      if (session.student_uid && !seenAttendees.has(session.student_uid)) {
        seenAttendees.add(session.student_uid);
        attendees.push(session.student_uid);
      }
    });
    window.wallDayDraft = {
      session_date: todayKey,
      text: chapters.length ? chapters.join(' · ') : '',
      tagged: attendees
    };

    const shareBtn = document.getElementById('shareDayBtn');
    if (shareBtn) {
      const inApp = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' &&
                       window.Capacitor.isNativePlatform());
      shareBtn.style.display = (teacherSchoolWall && !inApp && attendees.length) ? '' : 'none';
    }

    const absentListEl = document.getElementById('absentList');
    const absentCountEl = document.getElementById('teacherAbsentCount');
    const absentDateBadgeEl = document.getElementById('absentDateBadge');
    
    if (absentDateBadgeEl) {
      absentDateBadgeEl.innerHTML = '<i class="fas fa-calendar-times"></i> ' + formatAttendanceDate(todayKey);
    }

    const absentStudents = [];
    for (const uid in studentMap) {
      if (!uniqueStudents.has(uid)) {
        absentStudents.push(studentMap[uid]);
      }
    }

    if (absentCountEl) {
      absentCountEl.textContent = String(absentStudents.length);
    }

    if (absentListEl) {
      if (absentStudents.length === 0) {
        absentListEl.innerHTML = '<div class="attendance-empty"><i class="fas fa-check-circle" style="font-size:1.35rem; color:#10b981; margin-bottom:0.5rem;"></i><br>No inactive students in this view.</div>';
      } else {
        let absentHtml = '';
        absentStudents.forEach((student) => {
          const studentName = student.name || 'Student';
          const classLabel = getClassLabel(student.classId);
          absentHtml +=
            '<div class="attendance-item">' +
              '<div class="attendance-stamp" style="background: rgba(244, 63, 94, 0.1); color: #f43f5e;"><i class="fas fa-user-xmark"></i></div>' +
              '<div class="attendance-copy">' +
                '<strong>' + escapeHtml(studentName) + '</strong>' +
                '<span>Class: ' + escapeHtml(classLabel) + '</span>' +
              '</div>' +
            '</div>';
        });
        absentListEl.innerHTML = absentHtml;
      }
    }
  }


  function renderReviewQueue(reviews) {
    document.getElementById('pendingCountBadge').textContent = String(reviews.length);
    document.getElementById('teacherPendingReviews').textContent = String(reviews.length);
    const list = document.getElementById('reviewsList');
    list.replaceChildren();
    if (!reviews.length) {
      const empty = document.createElement('p');
      empty.className = 'attendance-empty';
      empty.textContent = 'No pending reviews in this class.';
      list.append(empty);
      return;
    }

    for (const review of reviews) {
      const item = document.createElement('div');
      item.className = 'review-item';
      const heading = document.createElement('strong');
      heading.textContent = review.studentName + ' · ' + getChapterTitle(review.chapId);
      const status = document.createElement('p');
      status.textContent = review.statusLabel || 'Teacher review pending';
      const answer = document.createElement('p');
      answer.className = 'student-discussion-text';
      answer.textContent = review.isSubmissionMissing ? 'The saved activity sheet is missing.' : review.answer;
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'role-secondary-action';
      open.textContent = 'View full sheet';
      open.addEventListener('click', () => window.openReviewModal(encodeURIComponent(JSON.stringify(review))));
      item.append(heading, status, answer, open);
      if (review.canTeacherApprove) {
        const quick = document.createElement('button');
        quick.type = 'button';
        quick.className = 'btn-approve ms-2';
        quick.textContent = 'Quick pass';
        quick.addEventListener('click', () => window.awardTeacherPoints(review.studentUid, review.chapId, review.subId));
        item.append(quick);
      }
      list.append(item);
    }
  }

  function bindTeacherOverview(students, reviews, sessions, studentMap) {
    const filter = document.getElementById('teacherWorkClass');
    const previous = filter.value;
    const classes = [...new Set(students.map((student) => getClassLabel(student.classId)))].sort();
    filter.replaceChildren(new Option('All classes', ''), ...classes.map((name) => new Option(name, name)));
    if (classes.includes(previous)) filter.value = previous;

    function update() {
      const className = filter.value;
      const roster = students.filter((student) => !className || getClassLabel(student.classId) === className);
      const members = Object.fromEntries(roster.map((student) => [student.uid, studentMap[student.uid]]));
      const queue = reviews.filter((review) => members[review.studentUid]);
      renderReviewQueue(queue);
      renderAttendancePanel(sessions, members);
      renderStudentRoster(roster, queue, sessions);

      document.getElementById('teacherStudentCount').textContent = String(roster.length);
      document.getElementById('teacherTopPoints').textContent = String(roster[0]?.totalPoints || 0);
      const active = Number(document.getElementById('teacherAttendanceCount').textContent) || 0;
      document.getElementById('overviewAttendanceSummary').textContent =
        active + ' of ' + roster.length + ' students opened an activity today.';
      document.getElementById('overviewReviewSummary').textContent = queue.length
        ? queue.length + ' ' + (queue.length === 1 ? 'activity' : 'activities') + ' waiting for review.'
        : 'You are all caught up.';
      const open = document.getElementById('reviewNextBtn');
      open.disabled = !queue.length;
      open.onclick = () => {
        window.switchTeacherSection('reviews', { scroll: false });
        window.openReviewModal(encodeURIComponent(JSON.stringify(queue[0])));
      };
      const upcoming = document.getElementById('teacherUpNextList');
      upcoming.replaceChildren();
      for (const review of queue.slice(0, 3)) {
        const item = document.createElement('li');
        item.textContent = review.studentName + ' · ' + getChapterTitle(review.chapId);
        upcoming.append(item);
      }
      document.getElementById('teacherUpNext').hidden = !queue.length;
    }

    filter.onchange = update;
    update();
  }

  function renderStudentRoster(leaderboardData, pendingReviews, attendanceDocs) {
    const rosterEl = document.getElementById('teacherStudentRoster');
    if (!rosterEl) return;

    if (!leaderboardData.length) {
      rosterEl.innerHTML = '<div class="attendance-empty"><i class="fas fa-user-graduate" style="font-size:1.35rem; color:#243d6b; margin-bottom:0.5rem;"></i><br>No students are available in your current teacher scope.</div>';
      return;
    }

    const pendingByStudent = {};
    pendingReviews.forEach((review) => {
      pendingByStudent[review.studentUid] = (pendingByStudent[review.studentUid] || 0) + 1;
    });

    const todayKey = new Date().toISOString().slice(0, 10);
    const latestAttendanceByStudent = {};
    attendanceDocs.forEach((session) => {
      const sessionKey = session.sessionDate || String(session.activityStartedAt || '').slice(0, 10);
      if (sessionKey !== todayKey) return;

      const existing = latestAttendanceByStudent[session.student_uid];
      const sessionTime = new Date(session.activityStartedAt || session.lastUpdatedAt || session.activityCompletedAt || 0).getTime();
      const existingTime = existing ? new Date(existing.activityStartedAt || existing.lastUpdatedAt || existing.activityCompletedAt || 0).getTime() : -1;
      if (!existing || sessionTime > existingTime) {
        latestAttendanceByStudent[session.student_uid] = session;
      }
    });

    let rosterHtml = '';
    let currentClassGroup = '';
    [...leaderboardData]
      .sort((left, right) => {
        const leftClass = getClassLabel(left.classId);
        const rightClass = getClassLabel(right.classId);
        return leftClass.localeCompare(rightClass, undefined, { sensitivity: 'base' }) || left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
      })
      .forEach((student) => {
        const latestSession = latestAttendanceByStudent[student.uid];
        const latestMeta = latestSession ? getAttendanceStatusMeta(latestSession) : null;
        const latestTitle = latestSession ? (latestSession.chapter_title || getChapterTitle(latestSession.chapter_id)) : 'No activity opened today';
        const latestTime = latestSession ? formatClockTime(latestSession.activityStartedAt || latestSession.lastUpdatedAt || latestSession.activityCompletedAt) : 'Awaiting activity';
        const reviewCount = pendingByStudent[student.uid] || 0;
        const completedCount = student.completedCount || 0;
        const studentName = escapeHtml(student.name);
        const classLabel = escapeHtml(getClassLabel(student.classId));
        const photoMarkup = student.photoURL
          ? '<img class="student-roster-photo" src="' + escapeHtml(student.photoURL) + '" alt="' + studentName + '">'
          : '<div class="student-avatar"><i class="fas fa-user-graduate"></i></div>';
        const reviewMarkup = reviewCount
          ? '<span class="attendance-pill revisit"><i class="fas fa-clipboard-check"></i> ' + reviewCount + ' pending review' + (reviewCount > 1 ? 's' : '') + '</span>'
          : '<span class="attendance-pill completed"><i class="fas fa-circle-check"></i> Reviews clear</span>';
        const attendanceMarkup = latestMeta
          ? '<span class="attendance-pill ' + latestMeta.className + '"><i class="fas ' + latestMeta.icon + '"></i> ' + escapeHtml(latestMeta.label) + '</span>'
          : '<span class="attendance-pill time"><i class="fas fa-clock"></i> No activity yet</span>';

        const currentStudentClass = getClassLabel(student.classId);
        if (currentStudentClass !== currentClassGroup) {
          if (currentClassGroup) {
            rosterHtml += '</div>';
          }

          currentClassGroup = currentStudentClass;
          rosterHtml +=
            '<div class="student-roster-group">' +
              '<div class="student-roster-group-title"><i class="fas fa-layer-group"></i> Class / Section: ' + escapeHtml(currentStudentClass) + '</div>';
        }

        const rosterActionMarkup = reviewCount
          ? '<div class="student-roster-actions"><button class="quick-link-action" type="button" onclick="switchTeacherSection(&quot;reviews&quot;)">Open Review Queue</button></div>'
          : (latestSession
            ? '<div class="student-roster-actions"><button class="quick-link-action secondary" type="button" onclick="switchTeacherSection(&quot;attendance&quot;)">Open Activity Log</button></div>'
            : '');

        rosterHtml +=
          '<div class="student-roster-item">' +
            '<div class="student-roster-copy">' +
              photoMarkup +
              '<div>' +
                '<strong>' + studentName + '</strong>' +
                '<span class="student-roster-classline">Class / Section: ' + classLabel + '</span>' +
                '<span>Points earned: ' + student.totalPoints + ' points | Chapters completed: ' + completedCount + '</span>' +
                '<div class="student-roster-meta">' +
                  reviewMarkup +
                  attendanceMarkup +
                  '<span class="attendance-pill duration"><i class="fas fa-book-open"></i> ' + escapeHtml(latestTitle) + '</span>' +
                  '<span class="attendance-pill time"><i class="fas fa-clock"></i> ' + escapeHtml(latestTime) + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            rosterActionMarkup +
          '</div>';
      });

    if (currentClassGroup) {
      rosterHtml += '</div>';
    }

    rosterEl.innerHTML = rosterHtml;
  }

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const waitOverlay = document.getElementById('authWaitOverlay');
      if (waitOverlay) waitOverlay.remove();
      const demoOverlay = document.getElementById('demoOverlay');
      if (demoOverlay) demoOverlay.remove();
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().role === 'teacher') {
          currentTeacher = { uid: user.uid, ...userDoc.data() };
          teacherSchoolId = currentTeacher.school_id;
          
          // The school doc is fetched unconditionally now. It used to be read
          // only when the teacher's own profile had no school_name cached,
          // which meant the wall settings below were missing for exactly the
          // teachers whose name was cached — most of them.
          if (teacherSchoolId) {
            try {
              const schoolSnap = await getDoc(doc(db, 'schools', teacherSchoolId));
              if (schoolSnap.exists()) {
                const schoolData = schoolSnap.data();
                if (!currentTeacher.school_name) {
                  currentTeacher.school_name = schoolData.name || teacherSchoolId;
                }
                if (!currentTeacher.school_logo_url && schoolData.logo_url) {
                  currentTeacher.school_logo_url = schoolData.logo_url;
                }
                teacherSchoolWall = schoolData.type === 'weekly' && schoolData.wall_enabled === true;
                refreshWallNav();
              }
            } catch (e) {
              console.warn('Failed to load school details:', e);
            }
          }
          
          document.getElementById('teacherDashboardView').classList.remove('d-none');
          initDashboard();
        } else {
          document.body.insertAdjacentHTML('beforeend', \`
            <div id="demoOverlay" style="position:fixed; inset:0; background:rgba(30, 45, 90, 0.85); backdrop-filter:blur(8px); display:flex; justify-content:center; align-items:center; z-index:99999;">
              <div style="background:white; padding:40px; border-radius:24px; text-align:center; max-width:400px; box-shadow: 0 20px 40px rgba(0,0,0,0.3);">
                 <i class="fas fa-lock" style="font-size:3rem; color:#1E2D5A; margin-bottom:20px;"></i>
                 <h3 style="font-family:'Fredoka One', cursive; color:#1E2D5A;">Teacher Login Required</h3>
                 <p style="color:#64748b; margin-bottom:25px;">You cannot view this page with your current account.</p>
                 <button onclick="window.location.href = 'auth.html'" style="width:100%; padding:12px; background:#1E2D5A; color:white; border:none; border-radius:12px; font-weight:bold; cursor:pointer; margin-bottom:12px;">Go to Login</button>
              </div>
            </div>
          \`);
        }
      } catch(e) { 
        console.error(e); 
        document.body.insertAdjacentHTML('beforeend', \`
            <div id="demoOverlay" style="position:fixed; inset:0; background:rgba(30, 45, 90, 0.85); backdrop-filter:blur(8px); display:flex; justify-content:center; align-items:center; z-index:99999;">
              <div style="background:white; padding:40px; border-radius:24px; text-align:center; max-width:400px; box-shadow: 0 20px 40px rgba(0,0,0,0.3);">
                 <i class="fas fa-exclamation-triangle" style="font-size:3rem; color:#ef4444; margin-bottom:20px;"></i>
                 <h3 style="font-family:'Fredoka One', cursive; color:#1E2D5A;">Connection Error</h3>
                 <p style="color:#64748b; margin-bottom:25px;">Could not connect to the database. Please check your internet connection.</p>
                 <button onclick="window.location.reload()" style="width:100%; padding:12px; background:#1E2D5A; color:white; border:none; border-radius:12px; font-weight:bold; cursor:pointer; margin-bottom:12px;">Retry</button>
              </div>
            </div>
          \`);
      }
    } else {
      const stored = (function () {
        try { return localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user'); } catch (e) { return null; }
      })();
      const isCap = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      const maxAttempts = isCap ? 12 : 6;
      if (stored) {
        document.body.insertAdjacentHTML('beforeend', \`
          <div id="authWaitOverlay" style="position:fixed; inset:0; background:rgba(30, 45, 90, 0.95); display:flex; flex-direction:column; justify-content:center; align-items:center; z-index:99999;">
             <i class="fas fa-spinner fa-spin" style="font-size:3rem; color:#E08020; margin-bottom:20px;"></i>
             <h3 style="font-family:'Fredoka One', cursive; color:#ffffff;">Restoring Session...</h3>
             <p style="color:#cbd5e1;">Please wait</p>
          </div>
        \`);
        let restored = false;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          await new Promise(function (r) { setTimeout(r, 1000); });
          if (auth.currentUser) { restored = true; break; }
        }
        const waitOverlay = document.getElementById('authWaitOverlay');
        if (waitOverlay) waitOverlay.remove();
        if (restored) return;
      }

      document.body.insertAdjacentHTML('beforeend', \`
        <div id="demoOverlay" style="position:fixed; inset:0; background:rgba(30, 45, 90, 0.85); backdrop-filter:blur(8px); display:flex; justify-content:center; align-items:center; z-index:99999;">
          <div style="background:white; padding:40px; border-radius:24px; text-align:center; max-width:400px; box-shadow: 0 20px 40px rgba(0,0,0,0.3);">
             <i class="fas fa-lock" style="font-size:3rem; color:#1E2D5A; margin-bottom:20px;"></i>
             <h3 style="font-family:'Fredoka One', cursive; color:#1E2D5A;">Teacher Login Required</h3>
             <p style="color:#64748b; margin-bottom:25px;">You must be logged in as a Teacher to track your class.</p>
             <button onclick="window.location.href = 'auth.html'" style="width:100%; padding:12px; background:#1E2D5A; color:white; border:none; border-radius:12px; font-weight:bold; cursor:pointer; margin-bottom:12px;">Go to Login</button>
          </div>
        </div>
      \`);
    }
  });

  async function initDashboard() {
    const schoolNameText = currentTeacher.school_name || 'Your School';
      document.getElementById('welcomeName').textContent = schoolNameText;
      const sidebarName = document.getElementById('sidebarProfileName');
      if (sidebarName) sidebarName.textContent = currentTeacher.name || 'Teacher';
      const sidebarPhoto = document.getElementById('sidebarProfilePhoto');
      if (sidebarPhoto && currentTeacher.photoURL) sidebarPhoto.src = currentTeacher.photoURL;
      const schoolLogo = document.getElementById('schoolLogoImg');
      if (schoolLogo && currentTeacher.school_logo_url) schoolLogo.src = currentTeacher.school_logo_url;
    document.getElementById('schoolNameTag').innerHTML = '<i class="fas fa-school"></i> School Access Granted';
    document.getElementById('classInfo').textContent = 'Loading class scope...';

    // 1. Fetch all students in the teacher's school
    const usersRef = collection(db, "users");
    let leaderboardData = [];
    let studentMap = {}; 
    let studentsSnap;

    if (!teacherSchoolId) {
      console.warn('[Teacher Dashboard] teacherSchoolId is missing. Skipping student fetch.');
      const rosterEl = document.getElementById('teacherStudentRoster');
      if (rosterEl) rosterEl.innerHTML = '<div style="padding: 2rem; background: #fee2e2; color: #991b1b; border-radius: 12px; text-align: center;"><i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 1rem;"></i><br><strong>School Link Missing</strong><br>Your teacher account is not linked to any school. Please ask your School Admin to provide a Teacher Invitation Code, or you will not be able to see any students.</div>';
    } else {
      const qStudents = query(usersRef, where("school_id", "==", teacherSchoolId));
      try {
        studentsSnap = await getDocs(qStudents);
      } catch(e) { console.error('[Teacher Dashboard] Failed to fetch students:', e); }
    }
    
    if (studentsSnap) {
      studentsSnap.forEach(docSnap => {
          let stu = docSnap.data();
          if (stu.role !== 'student') return;
        stu.uid = docSnap.id;
        stu.game_state = normalizeGameState(stu.game_state);
        studentMap[stu.uid] = stu;
        
        let points = stu.game_state.points;
        leaderboardData.push({
          uid: stu.uid,
          name: stu.name,
          totalPoints: points,
          classId: stu.class_id || '',
          photoURL: stu.photoURL || '',
          completedCount: stu.game_state.completed.length,
          game_state: stu.game_state
        });
      });
    }

    studentsById = studentMap;

    // The sheet pickers are built from the roster, so they can only be filled
    // once it exists. Called here rather than on section switch: a teacher who
    // opens Activity Sheets first would otherwise find an empty class list and
    // conclude the roster had not loaded.
    if (typeof window.initSheetControls === 'function') window.initSheetControls();

    console.log('[Teacher Dashboard] Found', Object.keys(studentMap).length, 'students for school', teacherSchoolId);
    Object.values(studentMap).forEach(function(s) {
      var gs = s.game_state || {};
      console.log('[Teacher Dashboard] Student:', s.name, '| completed:', (gs.completed||[]).length, '| parent_approved:', (gs.parent_approved||[]).length, '| teacher_approved:', (gs.teacher_approved||[]).length);
    });

    // Sort and Render Leaderboard
    leaderboardData.sort((a,b) => b.totalPoints - a.totalPoints);
    const classScopeMeta = getClassScopeMeta(leaderboardData);
    document.getElementById('teacherStudentCount').textContent = String(leaderboardData.length);
    document.getElementById('teacherTopPoints').textContent = leaderboardData.length ? String(leaderboardData[0].totalPoints) : '0';
    
    // Inject Auto-Sync Utility if 0 students
    if (leaderboardData.length === 0) {
      document.getElementById('classInfo').innerHTML = classScopeMeta.workspaceText + 
        '<br><br><button id="forceSyncBtn" style="background:var(--student-purple); color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-weight:bold; font-family:Sora, sans-serif;"><i class="fas fa-link"></i> Force Sync Unlinked Students</button>';
        
      setTimeout(() => {
        const syncBtn = document.getElementById('forceSyncBtn');
        if (syncBtn) {
          syncBtn.addEventListener('click', async () => {
            syncBtn.textContent = 'Syncing... Please wait';
            syncBtn.disabled = true;
            try {
              // Repair only students who registered with THIS school's invite
              // codes but whose profile is missing the school link. (Scanning
              // or claiming other schools' students is blocked by the rules.)
              const invSnap = await getDocs(query(collection(db, 'invites'),
                where('school_id', '==', teacherSchoolId),
                where('role', '==', 'student'),
                where('status', '==', 'used')));
              let fixed = 0;
              for (const inv of invSnap.docs) {
                const uid = inv.data().used_by_uid;
                if (!uid) continue;
                try {
                  await updateDoc(doc(db, 'users', uid), { school_id: teacherSchoolId });
                  fixed++;
                } catch (e) { /* already linked — nothing to fix */ }
              }
              alert(fixed + ' students have been linked to your school! Please refresh the page.');
              window.location.reload();
            } catch(err) {
              console.error(err);
              alert('Could not sync automatically. You may need to register the students using the correct Invitation Code. Error: ' + err.message);
              syncBtn.textContent = 'Force Sync Unlinked Students';
              syncBtn.disabled = false;
            }
          });
        }
      }, 500);
    } else {
      document.getElementById('classInfo').textContent = classScopeMeta.workspaceText;
    }

    const rosterClassChip = document.getElementById('teacherRosterClassChip');
    if (rosterClassChip) {
      rosterClassChip.innerHTML = '<i class="fas fa-user-group"></i> ' + escapeHtml(classScopeMeta.chipText);
    }

    const rosterSummary = document.getElementById('teacherRosterSummary');
    if (rosterSummary) {
      rosterSummary.textContent = classScopeMeta.rosterText;
    }

    const rankingScopeChip = document.getElementById('teacherRankingScopeChip');
    if (rankingScopeChip) {
      rankingScopeChip.innerHTML = '<i class="fas fa-trophy"></i> ' + escapeHtml(classScopeMeta.rankingText);
    }

    let lbHtml = '';
    leaderboardData.forEach((s, idx) => {
      let rankClass = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : 'rank-other'));
      const studentName = escapeHtml(s.name);
      const classLabel = escapeHtml(getClassLabel(s.classId));
      lbHtml += 
        '<div class="student-rank-item">' +
          '<div class="rank-badge ' + rankClass + '">' + (idx + 1) + '</div>' +
          '<div class="student-avatar"><i class="fas fa-user-graduate"></i></div>' +
          '<div class="student-rank-copy">' +
            '<div class="student-name">' + studentName + '</div>' +
            '<div class="student-rank-subtitle">Class / Section: ' + classLabel + '</div>' +
          '</div>' +
          '<div class="student-score">' + s.totalPoints + ' points</div>' +
        '</div>';
    });
    document.getElementById('leaderboardList').innerHTML = lbHtml;

    // 2. Fetch specific submissions matching teacher's students
    let pendingReviews = [];
    let subDocs = [];

    const seenSubmissionIds = new Set();
    const pushUniqueSubmissions = (snapshot) => {
        snapshot.forEach((docSnap) => {
        if (seenSubmissionIds.has(docSnap.id)) return;
        seenSubmissionIds.add(docSnap.id);
        subDocs.push({ id: docSnap.id, ...docSnap.data() });
      });
    };

    // Attempt primary school_id query
    const qSub = query(collection(db, "activity_submissions"), where("school_id", "==", teacherSchoolId));
    pushUniqueSubmissions(await getDocs(qSub));
    console.log('[Teacher Dashboard] Primary query returned', subDocs.length, 'submissions for school', teacherSchoolId);

    // Fallback for older or partially migrated submissions that are missing school_id.
    try {
      const studentUids = Object.keys(studentMap);
      for (let index = 0; index < studentUids.length; index += 10) {
        const studentUidChunk = studentUids.slice(index, index + 10);
        if (!studentUidChunk.length) continue;

        const qSubFallback = query(collection(db, "activity_submissions"), where("student_uid", "in", studentUidChunk));
        pushUniqueSubmissions(await getDocs(qSubFallback));
      }
      console.log('[Teacher Dashboard] After fallback, total submissions:', subDocs.length);
    } catch(fallbackErr) {
      console.warn('[Teacher Dashboard] Fallback submission query skipped (permission):', fallbackErr.message);
    }

    pendingReviews = buildPendingReviewQueue(studentMap, subDocs);
    paperSubmissionsById = {};
    subDocs.forEach((sub) => { paperSubmissionsById[sub.id] = sub; });
    if (typeof window.renderPaperRoster === 'function') window.renderPaperRoster();
    console.log('[Teacher Dashboard] Pending reviews for teacher:', pendingReviews.length, pendingReviews.map(function(r){ return r.studentName + ' / ' + r.chapId + ' / ready=' + r.canTeacherApprove; }));

    // 3. Fetch today's attendance sessions for this school
    let attendanceDocs = [];
    try {
      const attendanceSnap = await getDocs(query(collection(db, "activity_attendance"), where("school_id", "==", teacherSchoolId)));
      attendanceSnap.forEach((docSnap) => attendanceDocs.push({ id: docSnap.id, ...docSnap.data() }));
    } catch (attendanceError) {
      console.error('Attendance query error:', attendanceError);
    }

    window.teacherAttendanceData = attendanceDocs;
      window.teacherStudentMap = studentMap;
      window.renderRegisterTables();
    bindTeacherOverview(leaderboardData, pendingReviews, attendanceDocs, studentMap);
    window.switchTeacherSection(currentTeacherSection, { scroll: false });

    // Loaded even when the club panel is closed: the sidebar badge is how a
    // mentor learns there is anything waiting at all. Failing here must not
    // take the rest of the dashboard down with it.
    window.loadClubQueue().catch((e) => console.warn('[Club queue] initial load skipped:', e && e.message));

    // The complaint panel needs currentTeacher.role, which is set by the time
    // this runs; the queue is loaded here for the same reason as the habits.
    initComplaintPanel();
    window.loadValueQueue().catch((e) => console.warn('[Values queue] initial load skipped:', e && e.message));
  }

  function readTeacherNote() {
    const box = document.getElementById('rmTeacherNote');
    return box ? String(box.value || '').trim().slice(0, 500) : '';
  }

  window.awardTeacherPoints = async (studentUid, chapterId, submissionId = '') => {
    try {
      const reviewRef = doc(db, "activity_submissions", submissionId || (studentUid + '_' + chapterId));
      const reviewSnap = await getDoc(reviewRef);
      const studentRef = doc(db, "users", studentUid);
      const studentDoc = await getDoc(studentRef);
      if (!studentDoc.exists()) {
        alert("Student record not found.");
        return;
      }

      let state = normalizeGameState(studentDoc.data().game_state);

      if (!reviewSnap.exists()) {
        alert("This submission sheet is missing. Ask the student to reopen and resubmit the chapter first.");
        return;
      }

      // The "still waiting for parent approval" refusal used to live here.
      // A submitted sheet is now all the teacher needs.

      if (!state.teacher_approved.includes(chapterId)) {
        state.teacher_approved.push(chapterId);
        state.points += 50;
        await updateDoc(studentRef, { game_state: state });
      }

      await updateDoc(reviewRef, {
        reviewStatus: 'teacher_approved',
        teacherNotes: readTeacherNote(),
        teacherApprovedAt: new Date().toISOString(),
        teacherApprovedBy: currentTeacher ? currentTeacher.uid : '',
        updatedAt: new Date().toISOString()
      });
      
      closeReviewModal();
      initDashboard(); // Re-render
      alert("Answer marked as Excellent. 50 points awarded to the student.");
    } catch(err) {
      console.error(err);
      alert("Error saving approval.");
    }
  };

  window.rejectTeacherPoints = async (studentUid, chapterId, submissionId = '') => {
    const note = readTeacherNote();
    if (!note) {
      alert("Please write a short note first — the student and parent need to know what to fix.");
      const box = document.getElementById('rmTeacherNote');
      if (box) box.focus();
      return;
    }

    if (confirm("Send this back to the student to redo?")) {
      try {
        // Remove from student completed list so they can do it again
        const studentRef = doc(db, "users", studentUid);
        const studentDoc = await getDoc(studentRef);
        if (studentDoc.exists()) {
          let state = normalizeGameState(studentDoc.data().game_state);
          state.completed = state.completed.filter(id => id !== chapterId);
          state.parent_approved = state.parent_approved.filter(id => id !== chapterId);
          state.teacher_approved = state.teacher_approved.filter(id => id !== chapterId);
          await updateDoc(studentRef, { game_state: state });
        }

        // Keep the sheet. It used to be deleted outright, which threw away the
        // student's work and left nothing to attach this note to — the family
        // saw the chapter simply reappear with no idea why. The activity page
        // treats 'needs_redo' as editable, so the student reopens their own
        // answers with the teacher's note on top.
        await updateDoc(doc(db, "activity_submissions", submissionId || ("" + studentUid + "_" + chapterId)), {
          reviewStatus: 'needs_redo',
          teacherNotes: note,
          teacherReviewedAt: new Date().toISOString(),
          teacherApprovedAt: null,
          updatedAt: new Date().toISOString()
        });

        closeReviewModal();
        initDashboard();
        alert("Sent back to the student with your note.");
      } catch(e) {
        console.error(e);
        alert("Error rejecting submission.");
      }
    }
  };

  function getChapterTitle(chapId) {
    let title = chapId;
    ['book1', 'book2', 'book3'].forEach(b => {
      if(ACTIVITIES_DATA[b] && ACTIVITIES_DATA[b].chapters) {
        Object.values(ACTIVITIES_DATA[b].chapters).forEach(c => {
          if(c.id === chapId) title = c.title;
        });
      }
    });
    return title;
  }

    // Modal Logic
    const modalHTML = 
      '<div class="custom-modal-overlay" id="reviewModalOverlay">' +
        '<div class="custom-modal" id="reviewModal">' +
          '<button class="modal-close-btn" onclick="closeReviewModal()"><i class="fas fa-times"></i></button>' +
          '<h3 style="font-family: \\'Fredoka One\\', cursive; color:#1e293b;"><i class="fas fa-clipboard-check text-primary"></i> Activity Sheet Review</h3>' +
          '<p class="text-muted" id="rmStudentInfo" style="font-size: 0.9rem; margin-bottom: 20px;"></p>' +
          '<h5 style="color:#D63678; font-weight:800; font-size:1rem;">Discussion Answer:</h5>' +
          '<div class="student-discussion-text" id="rmDiscussion" style="background:#FDF8F5; border-color:#D63678;"></div>' +
          '<h5 style="color:#D63678; font-weight:800; font-size:1rem; margin-top:15px;">Daily Action Grid Summary:</h5>' +
          '<div class="grid-summary" id="rmGrid"></div>' +
          '<h5 style="color:#D63678; font-weight:800; font-size:1rem; margin-top:15px;">Parent Feedback:</h5>' +
          '<div class="grid-summary" id="rmParents" style="background: #FDF8F5; border-color:#E08020;"></div>' +
          // The family reads whatever is typed here in the Parent Area. Before
          // this box existed a teacher could only pass or reject, so a parent
          // saw a bare status and never learned why.
          '<h5 style="color:#243d6b; font-weight:800; font-size:1rem; margin-top:15px;"><i class="fas fa-comment-dots"></i> Your Note to the Family:</h5>' +
          '<textarea id="rmTeacherNote" class="form-control" rows="3" maxlength="500" placeholder="Optional. What did the student do well, or what should they work on? The parent sees this."></textarea>' +
          '<div class="text-center mt-4" id="rmActionBtn">' +
            '<!-- Injected dynamically -->' +
          '</div>' +
        '</div>' +
      '</div>';
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    function generateGridHtml(chapId, gridState) {
      let chapterData = null;
      ['book1', 'book2', 'book3'].forEach(b => {
        if(ACTIVITIES_DATA[b] && ACTIVITIES_DATA[b].chapters) {
          Object.values(ACTIVITIES_DATA[b].chapters).forEach(c => {
            if(c.id === chapId) {
               chapterData = c;
            }
          });
        }
      });
      
      if (!chapterData || !chapterData.sections) return '<p class="text-danger">Activity details not found.</p>';
      
      const statesList = ['', 'yes', 'no'];
      const iconList = {
        '': '<span style="color:#cbd5e1;">-</span>',
        'yes': '<i class="fas fa-check-circle text-success fs-5"></i>',
        'no': '<i class="fas fa-times-circle text-danger fs-5"></i>'
      };

      let htmlContent = '<div class="table-responsive"><table class="table table-bordered text-center align-middle" style="background:white; border-radius:10px; overflow:hidden;">';
      htmlContent += '<thead style="background:#FDF8F5; font-family: \\'Fredoka One\\', cursive; color:#1E2D5A;"><tr><th class="text-start">Activity</th><th>M</th><th>T</th><th>W</th><th>T</th><th>F</th><th>S</th><th>S</th></tr></thead><tbody>';
      
      let cellIndex = 0;
      chapterData.sections.forEach(section => {
        htmlContent += '<tr style="background:rgba(214,54,120,0.05); font-weight:bold; color:#D63678;"><td colspan="8" class="text-start p-2">' + section.heading + '</td></tr>';
        
        section.questions.forEach(q => {
          htmlContent += '<tr><td class="text-start fw-bold text-secondary p-2" style="font-size:0.85rem;">' + q + '</td>';
          for (let d = 0; d < 7; d++) {
             let stIdx = (gridState && gridState.cells && gridState.cells.length > cellIndex) ? gridState.cells[cellIndex] : 0;
             htmlContent += '<td class="p-1">' + iconList[statesList[stIdx]] + '</td>';
             cellIndex++;
          }
          htmlContent += '</tr>';
        });
      });
      htmlContent += '</tbody></table></div>';
      return htmlContent;
    }

    window.openReviewModal = (rawData) => {
      let rev = JSON.parse(decodeURIComponent(rawData));
      document.getElementById('rmStudentInfo').innerHTML = '<strong>' + escapeHtml(rev.studentName) + '</strong> &bull; ' + escapeHtml(getChapterTitle(rev.chapId));
      document.getElementById('rmDiscussion').innerText = rev.answer;
      
      let gridHtml = 'No grid data captured.';
      if (rev.source === 'paper') {
        // A paper sheet has no grid on purpose (PAPER_WORKFLOW_PLAN.md §3):
        // the photograph IS the record, when there is one.
        gridHtml = rev.scanPath
          ? '<div class="text-muted small mb-2"><i class="fas fa-file-pen"></i> Recorded from paper.</div><div id="rmPaperScan">Loading the sheet photo…</div>'
          : '<div class="text-muted"><i class="fas fa-file-pen"></i> Recorded from paper — no photo attached.</div>';
      } else if(rev.grid && rev.chapId) {
        gridHtml = generateGridHtml(rev.chapId, rev.grid);
      }
      document.getElementById('rmGrid').innerHTML = gridHtml;
      if (rev.source === 'paper' && rev.scanPath) {
        getDownloadURL(ref(storage, rev.scanPath)).then((url) => {
          const host = document.getElementById('rmPaperScan');
          if (!host) return;
          host.innerHTML = '<a target="_blank" rel="noopener"><img alt="Activity sheet photo" style="max-width:100%; max-height:420px; border-radius:10px; border:1px solid #e2e8f0;"></a>';
          host.querySelector('a').href = url;
          host.querySelector('img').src = url;
        }).catch(() => {
          const host = document.getElementById('rmPaperScan');
          if (host) host.textContent = 'The sheet photo could not be loaded.';
        });
      }

      let parentHtml = '';
      if(rev.parents && rev.parents.length > 0) {
        let validNotes = rev.parents.filter(n => n.trim() !== '');
        if(validNotes.length > 0) {
           parentHtml = '<ul>' + validNotes.map(n => '<li>' + escapeHtml(n) + '</li>').join('') + '</ul>';
        } else {
           parentHtml = 'No parent notes provided.';
        }
      } else {
        parentHtml = 'No parent notes provided.';
      }
      document.getElementById('rmParents').innerHTML = parentHtml;

      const noteBox = document.getElementById('rmTeacherNote');
      if (noteBox) {
        noteBox.value = rev.teacherNotes || '';
        noteBox.disabled = !rev.canTeacherApprove;
      }

      if (rev.canTeacherApprove) {
        document.getElementById('rmActionBtn').innerHTML = 
          '<button class="btn btn-outline-danger px-4 rounded-pill fw-bold mb-2 me-2" onclick="rejectTeacherPoints(' + jsArg(rev.studentUid) + ', ' + jsArg(rev.chapId) + ', ' + jsArg(rev.subId) + ')"><i class="fas fa-undo"></i> Reject (Needs Changes)</button>' +
          '<button class="btn btn-success px-4 rounded-pill fw-bold mb-2 shadow-sm" onclick="awardTeacherPoints(' + jsArg(rev.studentUid) + ', ' + jsArg(rev.chapId) + ', ' + jsArg(rev.subId) + ')"><i class="fas fa-star text-warning"></i> Mark Excellent & Award 50 points</button>';
      } else {
        document.getElementById('rmActionBtn').innerHTML =
          '<div class="alert ' + (rev.isSubmissionMissing ? 'alert-danger' : 'alert-info') + ' text-start mb-0">' +
            escapeHtml(rev.blockedReason || 'The saved activity sheet for this chapter could not be found.') +
          '</div>';
      }

      document.getElementById('reviewModalOverlay').style.display = 'flex';
      document.getElementById('reviewModal').classList.add('animate__animated', 'animate__zoomIn');
    };

    window.closeReviewModal = () => {
      document.getElementById('reviewModalOverlay').style.display = 'none';
      document.getElementById('reviewModal').classList.remove('animate__animated', 'animate__zoomIn');
    };

  window.logoutTeacher = () => {
        try { sessionStorage.setItem('ia_just_logged_out', '1'); } catch (e) {}
        signOut(auth).then(() => {
      localStorage.removeItem('auth_user');
      sessionStorage.removeItem('auth_user');
      window.location.replace('auth.html');
    }).catch(() => {
      localStorage.removeItem('auth_user');
      sessionStorage.removeItem('auth_user');
      window.location.replace('auth.html');
    });
  };

  // ── Teacher Profile Photo Upload ──
  async function uploadTeacherProfile(file) {
    if (!currentTeacher || !file) return;
    if (!file.type || !file.type.startsWith('image/')) { alert('Please select an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { alert('File too large. Max 5MB.'); return; }
    const sidebarPhoto = document.getElementById('sidebarProfilePhoto');
    const badge = document.querySelector('#sidebarAvatarClickArea .sidebar-cam-badge');
    if (badge) badge.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const scope = currentTeacher.school_id ? 'schools/' + currentTeacher.school_id : 'independent';
      const storageRef = ref(storage, scope + '/users/' + currentTeacher.uid + '/profile-' + Date.now() + '.' + ext);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'users', currentTeacher.uid), { photoURL: downloadURL });
      currentTeacher.photoURL = downloadURL;
      if (sidebarPhoto) sidebarPhoto.src = downloadURL;
    } catch (err) {
      console.error('Teacher profile upload error:', err);
      alert('Upload failed. Please try again.');
    } finally {
      if (badge) badge.innerHTML = '<i class="fas fa-camera"></i>';
    }
  }

  // File input is now directly inside avatar div — direct user touch triggers picker
  const teacherFileInput = document.getElementById('teacherProfileFileInput');
  if (teacherFileInput) {
    teacherFileInput.addEventListener('change', async (e) => {
      if (e.target.files && e.target.files[0]) {
        await uploadTeacherProfile(e.target.files[0]);
        e.target.value = '';
      }
    });
  }
    
</script>
`

