import { html, raw } from 'hono/html'
import activitiesData from '../data/activities.json'
import { firebaseConfigJS } from '../lib/firebaseConfig'
import { ParentGateModal } from './ParentGateModal'
import { emulatorConnectJS } from '../lib/devEmulators'
import { parentGateHelpersJS } from '../lib/parentGateService'
import { activeChildHelpersJS } from '../lib/activeChild'
import { clubHelpersJS } from '../lib/clubData'
import { valueEconomyHelpersJS } from '../lib/valueEconomy'
import { HouseQuizModal } from './HouseQuizModal'
import { houseQuizHelpersJS } from '../lib/houseQuiz'

export const ActivityDashboard = () => html`
<style>
  /* Fonts loaded via <link> in layout — no duplicate @import needed */

  :root {
    --student-blue: #243d6b;
    --student-blue-deep: #1d3156;
    --student-pink: #cf296d;
    --student-orange: #ea8300;
    --student-tan: #cb955d;
    --student-ink: #1b2942;
    --student-muted: #6f7f96;
    --student-line: #dce6f1;
    --student-soft-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
  }

  * {
    box-sizing: border-box;
  }

  .d-none {
    display: none !important;
  }

  .student-page {
    min-height: 100vh;
    margin: 0;
    background:
      radial-gradient(circle at top left, rgba(207,41,109,0.22), transparent 25%),
      radial-gradient(circle at bottom right, rgba(234,131,0,0.18), transparent 24%),
      linear-gradient(135deg, #0c1730 0%, #1d3156 100%);
    font-family: 'Nunito', sans-serif;
    color: var(--student-ink);
  }

  .dashboard-shell {
    min-height: 100vh;
    width: 100%;
    display: grid;
    grid-template-columns: 160px minmax(0, 1fr);
    background: linear-gradient(180deg, #edf3fb 0%, #f7f9fc 100%);
  }

  .sidebar-panel {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    padding: 1rem 0.75rem;
    background: linear-gradient(180deg, #1a2e50 0%, #12213a 100%);
    color: #ffffff;
    min-height: 100vh;
  }

  /* Profile section at top of sidebar */
  .sidebar-profile-top {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
    padding: 0.5rem 0 0.9rem;
    border-bottom: 1px solid rgba(255,255,255,0.10);
  }
  .sidebar-profile-top .sidebar-brand-art {
    width: 62px;
    height: 62px;
    flex: 0 0 62px;
  }
  .sidebar-profile-top .sidebar-title {
    font-family: 'Sora', sans-serif;
    font-size: 0.82rem;
    font-weight: 700;
    color: #ffffff;
    text-align: center;
    word-break: break-word;
    line-height: 1.3;
  }

  /* ============================================================
     SIDEBAR BRAND v2 — profile + compact school chip with icons
     ============================================================ */
  .sidebar-brand-v2 {
    display: flex !important;
    flex-wrap: nowrap !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 0.5rem !important;
    padding: 0.45rem 0.5rem 0.85rem !important;
    border-bottom: 1px solid rgba(255,255,255,0.12) !important;
  }
  .sidebar-profile-cluster {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
    flex: 1 1 auto;
  }
  .sidebar-profile-cluster .sidebar-brand-art {
    width: 48px;
    height: 48px;
    flex: 0 0 48px;
    border-radius: 50%;
    border-width: 2px;
  }
  .sidebar-name-block {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
  }
  .sidebar-name-block .sidebar-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 8rem;
    font-size: 0.92rem;
  }
  .sidebar-school-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.28rem 0.36rem 0.28rem 0.32rem;
    border-radius: 999px;
    background: rgba(255,255,255,0.10);
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), 0 6px 14px rgba(7,17,29,0.18);
    flex: 0 0 auto;
    min-width: 0;
  }
  .sidebar-school-art {
    width: 26px;
    height: 26px;
    flex: 0 0 26px;
    border-radius: 8px;
    overflow: hidden;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.18);
    position: relative;
  }
  .sidebar-school-art img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .sidebar-school-cam-badge {
    position: absolute;
    bottom: -2px;
    right: -2px;
    background: #D63678;
    border-radius: 50%;
    width: 14px;
    height: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    border: 1.5px solid #1f3559;
  }
  .sidebar-school-cam-badge i {
    color: #fff;
    font-size: 6px;
  }
  .sidebar-school-name {
    font-family: 'Sora', sans-serif;
    font-size: 0.72rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.2px;
    max-width: 5.5rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sidebar-chip-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin-left: 0.1rem;
  }
  .sidebar-icon-btn {
    width: 26px;
    height: 26px;
    flex: 0 0 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1px solid rgba(255,255,255,0.22);
    background: rgba(255,255,255,0.12);
    color: #ffffff;
    cursor: pointer;
    font-size: 0.72rem;
    transition: transform 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
  }
  .sidebar-icon-btn:hover {
    transform: translateY(-1px);
    background: rgba(255,255,255,0.22);
  }
  .sidebar-icon-btn.home {
    background: linear-gradient(135deg, #3a5891 0%, #243d6b 100%);
    border-color: rgba(255,255,255,0.28);
    box-shadow: 0 4px 10px rgba(36,61,107,0.35);
  }
  .sidebar-icon-btn.logout {
    background: linear-gradient(135deg, #ef4444 0%, #cf296d 100%);
    border-color: rgba(239,68,68,0.45);
    box-shadow: 0 4px 10px rgba(239,68,68,0.35);
  }
  .sidebar-icon-btn.logout:hover {
    background: linear-gradient(135deg, #dc2626 0%, #b91c5e 100%);
    box-shadow: 0 6px 14px rgba(239,68,68,0.45);
  }
  .sidebar-icon-btn.refresh {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    border-color: rgba(16,185,129,0.45);
    box-shadow: 0 4px 10px rgba(16,185,129,0.35);
  }
  .sidebar-icon-btn.refresh:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    box-shadow: 0 6px 14px rgba(16,185,129,0.45);
  }
  .sidebar-icon-btn.back {
    background: linear-gradient(135deg, #64748b 0%, #475569 100%);
    border-color: rgba(100,116,139,0.45);
    box-shadow: 0 4px 10px rgba(100,116,139,0.35);
  }
  .sidebar-icon-btn.back:hover {
    background: linear-gradient(135deg, #475569 0%, #334155 100%);
    box-shadow: 0 6px 14px rgba(100,116,139,0.45);
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.25rem 0.35rem 0.95rem;
    border-bottom: 1px solid rgba(255,255,255,0.12);
  }

  .sidebar-brand-art {
    width: 64px;
    height: 64px;
    flex: 0 0 64px;
    border-radius: 50%;
    background: rgba(255,255,255,0.1);
    border: 3px solid rgba(255,255,255,0.8);
    box-shadow: 0 10px 24px rgba(7,17,29,0.3);
    position: relative;
    cursor: pointer;
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }
  .sidebar-brand-art:hover {
    transform: scale(1.05);
    box-shadow: 0 14px 28px rgba(7,17,29,0.4);
    border-color: #ffffff;
  }
  .sidebar-brand-art img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
  }

  .sidebar-brand-art .sidebar-cam-badge {
    position: absolute;
    bottom: -2px;
    right: -2px;
    background: #ffffff;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    box-shadow: 0 4px 10px rgba(0,0,0,0.25);
    border: 1px solid #e2e8f0;
    transition: background 0.2s;
  }
  .sidebar-brand-art:hover .sidebar-cam-badge {
    background: #f8fafc;
  }
  .sidebar-brand-art .sidebar-cam-badge i {
    color: #29416d;
    font-size: 11px;
  }

  .workspace-art {
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .workspace-art:hover {
    transform: scale(1.05);
    box-shadow: 0 8px 20px rgba(0,0,0,0.25);
  }
  .workspace-art .school-cam-badge {
    position: absolute;
    bottom: 2px;
    right: 2px;
    background: #D63678;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }
  .workspace-art .school-cam-badge i {
    color: #fff;
    font-size: 9px;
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

  /* School name, sitting quietly under the student's own name. This replaces
     the old "SCHOOL DASHBOARD" banner further down the page, which spent a
     full-width card on one line of text. Kept small and uppercase-tracked so
     it reads as a label rather than competing with the name above it. */
  .sidebar-school {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    line-height: 1.3;
    color: rgba(255, 255, 255, 0.62);
    margin-top: 0.15rem;
    text-align: center;
  }
  .sidebar-school:empty {
    display: none;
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
    background: linear-gradient(135deg, var(--student-blue) 0%, #2b4677 52%, var(--student-pink) 100%);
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
    min-width: 0;
  }

  .dashboard-home-btn,
  .profile-manage-btn,
  .dashboard-ghost-btn,
  .unlock-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: none;
    cursor: pointer;
    font-family: 'Sora', sans-serif;
    font-size: 0.78rem;
    font-weight: 700;
    transition: transform 0.2s, box-shadow 0.2s, background 0.2s, border-color 0.2s;
  }

  .dashboard-home-btn {
    padding: 0.7rem 0.95rem;
    border-radius: 14px;
    background: rgba(255,255,255,0.16);
    color: #ffffff;
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow: 0 12px 24px rgba(7,17,29,0.12);
  }

  .dashboard-home-btn:hover,
  .profile-manage-btn:hover,
  .dashboard-ghost-btn:hover,
  .unlock-btn:hover {
    transform: translateY(-1px);
  }

  .workspace-profile-card {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.55rem 0.8rem;
    border-radius: 14px;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.16);
    min-width: 0;
  }

  .workspace-profile-actions {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    flex-wrap: wrap;
  }

  .profile-avatar-shell {
    width: 52px;
    height: 52px;
    flex: 0 0 52px;
    border-radius: 16px;
    overflow: hidden;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow: 0 12px 22px rgba(7,17,29,0.14);
  }

  .profile-avatar-shell img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .profile-copy {
    min-width: 0;
    flex: 1 1 auto;
  }

  .profile-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.8rem;
    font-weight: 700;
    color: #ffffff;
  }

  .profile-copy span {
    display: block;
    margin-top: 0.16rem;
    font-size: 0.72rem;
    font-weight: 700;
    color: rgba(255,255,255,0.72);
    line-height: 1.35;
  }

  .profile-manage-btn {
    padding: 0.68rem 0.8rem;
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(241,245,249,0.96));
    color: var(--student-blue-deep);
    border: 1px solid rgba(255,255,255,0.3);
    box-shadow: 0 12px 22px rgba(15,23,42,0.1);
    white-space: nowrap;
  }

  /* ===== Champions Board ===== */
  .champions-board {
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%);
    border-radius: 20px;
    padding: 24px 20px 20px;
    margin-bottom: 18px;
    position: relative;
    overflow: hidden;
    box-shadow: 0 12px 32px rgba(15, 52, 96, 0.35);
  }
  .champions-board::before {
    content: '';
    position: absolute; inset: 0;
    background:
      radial-gradient(circle at 10% 20%, rgba(255,215,0,0.12), transparent 40%),
      radial-gradient(circle at 90% 80%, rgba(214,54,120,0.10), transparent 40%);
    pointer-events: none;
  }
  .champions-header {
    text-align: center; margin-bottom: 18px; position: relative; z-index: 1;
  }
  .champions-header h3 {
    font-family: 'Sora', sans-serif;
    color: #FFD700; font-size: 1.15rem; font-weight: 800;
    margin: 0 0 4px; letter-spacing: 0.5px;
    text-shadow: 0 0 20px rgba(255,215,0,0.4);
  }
  .champions-header p {
    color: rgba(255,255,255,0.7); font-size: 0.8rem; margin: 0;
    font-weight: 600;
  }
  .champions-podium {
    display: flex; justify-content: center; align-items: flex-end;
    gap: 12px; position: relative; z-index: 1;
  }
  .podium-slot {
    display: flex; flex-direction: column; align-items: center;
    text-align: center; flex: 0 0 auto; width: 100px;
  }
  .podium-slot.rank-1 { order: 2; }
  .podium-slot.rank-2 { order: 1; }
  .podium-slot.rank-3 { order: 3; }
  .podium-avatar-wrap {
    position: relative; margin-bottom: 6px;
  }
  .podium-avatar {
    width: 56px; height: 56px; border-radius: 50%; object-fit: cover;
    border: 3px solid rgba(255,255,255,0.3);
  }
  .rank-1 .podium-avatar { width: 68px; height: 68px; border-color: #FFD700; box-shadow: 0 0 18px rgba(255,215,0,0.5); }
  .rank-2 .podium-avatar { border-color: #C0C0C0; }
  .rank-3 .podium-avatar { border-color: #CD7F32; }
  .podium-crown {
    position: absolute; top: -16px; left: 50%; transform: translateX(-50%);
    font-size: 20px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
  }
  .podium-badge {
    position: absolute; bottom: -4px; left: 50%; transform: translateX(-50%);
    width: 22px; height: 22px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 900; color: #fff;
    box-shadow: 0 2px 6px rgba(0,0,0,0.35);
  }
  .rank-1 .podium-badge { background: linear-gradient(135deg, #FFD700, #FFA500); }
  .rank-2 .podium-badge { background: linear-gradient(135deg, #C0C0C0, #8a8a8a); }
  .rank-3 .podium-badge { background: linear-gradient(135deg, #CD7F32, #8B4513); }
  .podium-name {
    color: #fff; font-size: 0.78rem; font-weight: 700;
    max-width: 96px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    margin-bottom: 2px;
  }
  .podium-xp {
    color: #FFD700; font-family: 'Orbitron', monospace;
    font-size: 0.75rem; font-weight: 800;
  }
  .podium-bar {
    width: 80px; border-radius: 8px 8px 0 0; margin-top: 6px;
  }
  .rank-1 .podium-bar { height: 64px; background: linear-gradient(180deg, #FFD700 0%, #cc8800 100%); }
  .rank-2 .podium-bar { height: 46px; background: linear-gradient(180deg, #C0C0C0 0%, #7a7a7a 100%); }
  .rank-3 .podium-bar { height: 32px; background: linear-gradient(180deg, #CD7F32 0%, #8B4513 100%); }
  .champions-gift-banner {
    margin-top: 14px; text-align: center; position: relative; z-index: 1;
    background: linear-gradient(90deg, rgba(255,215,0,0.12), rgba(214,54,120,0.12));
    border: 1px solid rgba(255,215,0,0.25); border-radius: 12px;
    padding: 10px 14px;
  }
  .champions-gift-banner p {
    margin: 0; color: #FFD700; font-size: 0.82rem; font-weight: 700;
    line-height: 1.4;
  }
  .champions-gift-banner .gift-icon {
    font-size: 1.1rem; margin-right: 4px;
  }
  .champions-loading {
    text-align: center; padding: 20px; color: rgba(255,255,255,0.5);
    font-size: 0.85rem;
  }
  @media (max-width: 480px) {
    .podium-slot { width: 85px; }
    .podium-avatar { width: 48px; height: 48px; }
    .rank-1 .podium-avatar { width: 58px; height: 58px; }
    .podium-bar { width: 65px; }
    .champions-podium { gap: 8px; }
  }

  .student-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(290px, 0.8fr);
    gap: 0.75rem;
    align-items: start;
  }

  .surface-card {
    background: linear-gradient(180deg, rgba(255,255,255,0.98), rgba(249,251,253,0.98));
    border: 1px solid var(--student-line);
    border-radius: 16px;
    padding: 0.9rem;
    box-shadow: var(--student-soft-shadow);
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.7rem;
    margin-bottom: 0.8rem;
    padding-bottom: 0.72rem;
    border-bottom: 1px solid var(--student-line);
  }

  .section-heading {
    display: flex;
    align-items: flex-start;
    gap: 0.7rem;
    min-width: 0;
  }

  .section-heading h3 {
    margin: 0;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
    font-weight: 800;
    color: var(--student-ink);
  }

  .section-heading p {
    margin: 0.2rem 0 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--student-muted);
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
    color: var(--student-pink);
    font-size: 0.74rem;
    font-weight: 800;
  }

  .toolbar-block {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.9rem;
  }

  .toolbar-info {
    min-width: 0;
  }

  .toolbar-info h3 {
    margin: 0.55rem 0 0;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
    font-weight: 800;
    color: var(--student-ink);
  }

  .toolbar-info p {
    margin: 0.28rem 0 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--student-muted);
    line-height: 1.45;
  }

  .dashboard-ghost-btn {
    padding: 0.72rem 0.92rem;
    border-radius: 12px;
    background: linear-gradient(180deg, #ffffff 0%, #f7fafc 100%);
    color: var(--student-blue);
    border: 1px solid var(--student-line);
    box-shadow: 0 10px 20px rgba(15,23,42,0.06);
    white-space: nowrap;
  }

  #backToBooksBtn {
    background: linear-gradient(135deg, var(--student-blue) 0%, #3b5998 100%);
    color: #fff;
    border: none;
    padding: 0.65rem 1.3rem;
    border-radius: 14px;
    font-weight: 800;
    font-size: 0.92rem;
    box-shadow: 0 6px 18px rgba(36, 61, 107, 0.35);
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    animation: backBtnPulse 2s ease-in-out infinite;
    letter-spacing: 0.3px;
  }
  #backToBooksBtn i {
    margin-right: 6px;
  }
  #backToBooksBtn:hover,
  #backToBooksBtn:active {
    transform: translateY(-2px) scale(1.03);
    box-shadow: 0 10px 24px rgba(36, 61, 107, 0.45);
  }
  @keyframes backBtnPulse {
    0%, 100% { box-shadow: 0 6px 18px rgba(36, 61, 107, 0.35); }
    50% { box-shadow: 0 6px 24px rgba(36, 61, 107, 0.55), 0 0 0 4px rgba(36, 61, 107, 0.12); }
  }

  .catalog-grid {
    display: grid;
    /* Four fixed columns squeezed each card to ~110px, which is why the two
       chips on a book card stacked instead of sitting side by side. */
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 1rem;
  }

  /* Chapter view: single-column full-width list */
  .catalog-grid.chapter-mode {
    grid-template-columns: 1fr !important;
    gap: 0.6rem !important;
  }
  .catalog-grid.chapter-mode .library-item {
    border-radius: 16px;
  }

  .library-item {
    background: #ffffff;
    border-radius: 16px;
    padding: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid rgba(41, 65, 109, 0.08);
    box-shadow: 0 2px 8px rgba(15,23,42,0.06);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    overflow: hidden;
  }

  .library-item[role="button"] {
    cursor: pointer;
  }

  .library-item[role="button"]:hover,
  .library-item[role="button"]:focus-visible {
    transform: translateY(-2px);
    box-shadow: 0 14px 24px rgba(15,23,42,0.08);
    border-color: rgba(36,61,107,0.22);
    outline: none;
  }

  .library-item.locked {
    background: #f8fbfe;
    border-style: dashed;
    border-color: #d6dfeb;
  }

  .library-cover {
    position: relative;
    width: 100%;
    aspect-ratio: 3/4;
    background: linear-gradient(180deg, #f0f5fb 0%, #dce7f7 100%);
    overflow: hidden;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .library-cover img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: contain;   /* full book cover, no cropping */
    object-position: center;
    transition: transform 0.3s ease;
    image-rendering: auto;
  }

  .library-item[role="button"]:hover .library-cover img {
    transform: scale(1.03);
  }

  .library-topline {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .book-chip,
  .status-pill,
  .chapter-order-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.28rem 0.52rem;
    border-radius: 999px;
    font-size: 0.62rem;
    font-weight: 700;
  }

  .book-chip {
    background: #f6f9fd;
    border: 1px solid var(--student-line);
    color: var(--student-blue);
  }

  .book-chip.muted {
    color: var(--student-muted);
  }

  /* A book whose chapters are not written yet: readable, clearly not open,
     and not dressed up as something to tap. */
  .book-chip.soon {
    background: #fdf3e3;
    border-color: transparent;
    color: #9a6510;
  }

  .library-item.is-upcoming {
    cursor: default;
  }

  .library-item.is-upcoming .library-cover img {
    filter: grayscale(0.55);
    opacity: .72;
  }

  .library-item.is-upcoming .library-title {
    color: var(--student-muted);
  }

  .lib-soon-note {
    display: inline-block;
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--student-muted);
  }

  .library-body {
    padding: 0.6rem 0.7rem 0.7rem;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    flex: 1;
  }

  .library-title {
    font-family: 'Sora', sans-serif;
    font-size: 0.76rem;
    font-weight: 800;
    color: var(--student-ink);
    line-height: 1.3;
    margin: 0;
  }

  .library-subtitle {
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--student-muted);
    line-height: 1.4;
    margin: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .library-meta {
    margin-top: auto;
    padding-top: 0.4rem;
    display: flex;
    align-items: center;
  }

  /* Pink View Chapters button */
  .lib-view-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.38rem 0.7rem;
    border-radius: 8px;
    background: var(--ds-navy, #16294d);
    border: none;
    color: #ffffff;
    font-family: 'Sora', sans-serif;
    font-size: 0.65rem;
    font-weight: 700;
    cursor: pointer;
    transition: transform 0.18s ease, box-shadow 0.18s ease;
    box-shadow: none;
    white-space: nowrap;
    pointer-events: none;
  }
  .library-item[role="button"]:hover .lib-view-btn {
    background: var(--ds-navy-soft, #1e3560);
  }

  .library-subtitle {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--student-muted);
    line-height: 1.4;
    margin: 0;
  }

  .library-meta {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .status-pill.ready {
    background: #fff2f8;
    color: var(--student-pink);
  }

  .status-pill.completed {
    background: #dcfce7;
    color: #15803d;
  }

  .status-pill.pending {
    background: #fff3cd;
    color: #856404;
  }

  .status-pill.teacher {
    background: #e0f2fe;
    color: #0369a1;
  }

  .status-pill.locked {
    background: #f1f5f9;
    color: #64748b;
  }

  /* ── Chapter card: redesigned single-row layout ── */
  .chapter-card-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.1rem 1rem 1.35rem;
    position: relative;
  }

  .chapter-accent {
    position: absolute;
    left: 0; top: 12%; bottom: 12%;
    width: 4px;
    border-radius: 0 4px 4px 0;
    box-shadow: 0 4px 14px rgba(0,0,0,0.12);
  }

  .chapter-icon {
    width: 56px;
    height: 56px;
    flex: 0 0 56px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    color: #ffffff;
    font-size: 1.4rem;
    box-shadow: 0 10px 20px rgba(15,23,42,0.18), inset 0 1px 0 rgba(255,255,255,0.25);
  }

  .chapter-icon.locked {
    background: linear-gradient(135deg, #cbd5e1, #94a3b8) !important;
    color: #f8fafc;
    box-shadow: 0 4px 10px rgba(100,116,139,0.18);
  }

  .chapter-text {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .chapter-text .ch-kicker {
    font-family: 'Sora', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--student-muted);
    line-height: 1;
  }

  .chapter-text .ch-title {
    font-family: 'Sora', sans-serif;
    font-size: 0.98rem;
    font-weight: 800;
    color: var(--student-ink);
    line-height: 1.3;
    margin: 0;
    word-break: normal;
    overflow-wrap: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .chapter-action {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    margin-left: 0.25rem;
  }

  .unlock-btn {
    padding: 0.55rem 0.85rem;
    border-radius: 12px;
    background: linear-gradient(135deg, var(--student-orange) 0%, #d97706 100%);
    color: #ffffff;
    font-family: 'Sora', sans-serif;
    font-size: 0.78rem;
    font-weight: 700;
    border: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    box-shadow: 0 10px 22px rgba(234,131,0,0.28);
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .unlock-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 14px 26px rgba(234,131,0,0.36);
  }

  .progress-card {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }

  .journey-stack {
    display: grid;
    gap: 0.65rem;
  }

  .journey-item {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.75rem 0.82rem;
    border-radius: 14px;
    background: #ffffff;
    border: 1px solid var(--student-line);
  }

  .journey-icon {
    width: 38px;
    height: 38px;
    flex: 0 0 38px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    color: #ffffff;
    font-size: 0.92rem;
  }

  .journey-icon.unlocked {
    background: linear-gradient(180deg, #314a7f 0%, #243d6b 100%);
  }

  .journey-icon.approved {
    background: linear-gradient(180deg, #df4a82 0%, #cf296d 100%);
  }

  .journey-icon.parent {
    background: linear-gradient(180deg, #f0a43d 0%, #ea8300 100%);
  }

  .journey-icon.teacher {
    background: linear-gradient(180deg, #d6a16d 0%, #cb955d 100%);
  }

  .journey-copy {
    min-width: 0;
    flex: 1 1 auto;
  }

  .journey-copy strong {
    display: block;
    font-family: 'Sora', sans-serif;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--student-ink);
  }

  .journey-copy span {
    display: block;
    margin-top: 0.16rem;
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--student-muted);
    line-height: 1.35;
  }

  .journey-value {
    font-family: 'Sora', sans-serif;
    font-size: 1.05rem;
    font-weight: 800;
    color: var(--student-blue);
    white-space: nowrap;
  }

  .journey-note {
    padding: 0.82rem 0.9rem;
    border-radius: 14px;
    background: linear-gradient(180deg, #fff7ed 0%, #fffbf5 100%);
    border: 1px solid rgba(234,131,0,0.18);
    color: #9a3412;
    font-size: 0.78rem;
    font-weight: 800;
    line-height: 1.5;
  }

  .error-card {
    text-align: center;
  }

  .error-card h3 {
    margin: 0.65rem 0 0.3rem;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
    font-weight: 800;
    color: var(--student-ink);
  }

  .error-card p {
    margin: 0.2rem 0;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--student-muted);
  }

  .empty-state {
    grid-column: 1 / -1;
    padding: 1.2rem;
    text-align: center;
    border-radius: 18px;
    border: 1px dashed #cbd5e1;
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  }

  .empty-state h4 {
    margin: 0.5rem 0 0.2rem;
    font-family: 'Sora', sans-serif;
    font-size: 0.92rem;
    font-weight: 800;
    color: var(--student-ink);
  }

  .empty-state p {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--student-muted);
  }

  .skeleton-card {
    min-height: 280px;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }

    100% {
      background-position: -200% 0;
    }
  }

  @media (max-width: 1120px) {
    .dashboard-shell {
      grid-template-columns: 1fr;
    }

    .sidebar-panel {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      /* Below this width the shell is a single column, so the sidebar is a
         strip above the content rather than a full-height rail. Without
         releasing the 100vh floor it stayed a whole screen tall while holding
         about 56px of content, which is what left the huge empty gaps between
         the avatar, the nav and the logout button on phones. */
      min-height: 0;
    }

    .sidebar-brand {
      flex: 1 1 auto;
      padding-bottom: 0;
      border-bottom: none;
    }

    .sidebar-nav {
      width: 100%;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .student-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 720px) {
    .dashboard-main {
      padding: 0.7rem;
    }

    .workspace-bar {
      flex-wrap: wrap;
      padding: 0.85rem;
    }

    .workspace-actions {
      width: 100%;
      flex-direction: column;
      align-items: stretch;
    }

    .workspace-profile-card {
      width: 100%;
      flex-wrap: wrap;
    }

    .profile-manage-btn,
    .dashboard-home-btn,
    .dashboard-ghost-btn {
      width: 100%;
    }

    .sidebar-nav {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .toolbar-block {
      flex-wrap: wrap;
    }

    .catalog-grid {
      gap: 0.6rem;
    }
  }

  /* ============================================================
     DESKTOP POLISH — Student Activities Dashboard
     ============================================================ */
  :root {
    --brand-primary: #29416d;
    --brand-secondary: #cf296d;
    --brand-tertiary: #ea8300;
    --brand-success: #34d399;
    --brand-danger: #ef4444;
  }

  @media (min-width: 1280px) {
    .student-page .dashboard-shell { grid-template-columns: 260px minmax(0, 1fr) !important; }
  }
  @media (min-width: 1600px) {
    .student-page .dashboard-shell { grid-template-columns: 280px minmax(0, 1fr) !important; }
    .student-page .catalog-grid { gap: 1.5rem !important; }
  }

  .student-page .library-item,


  .student-page .panel-card,


  .student-page .section-card,


  .student-page .widget-card {
    border-radius: 20px !important;
    box-shadow: 0 6px 22px rgba(41, 65, 109, 0.08), 0 1px 3px rgba(41, 65, 109, 0.04) !important;
    border: 1px solid rgba(41, 65, 109, 0.06) !important;
    transition: transform 0.25s ease, box-shadow 0.25s ease !important;
  }
  .student-page .library-item[role="button"]:hover {
    transform: translateY(-3px) !important;
    box-shadow: 0 14px 34px rgba(41, 65, 109, 0.12), 0 3px 8px rgba(41, 65, 109, 0.05) !important;
  }

  @media (max-width: 1199px) and (min-width: 768px) {
    .student-page .dashboard-shell { grid-template-columns: 200px minmax(0, 1fr) !important; }
    .student-page .catalog-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
  }
  @media (max-width: 767px) {
    .student-page .library-item { padding: 1rem !important; }
    /* Phones never had a column rule of their own, so the grid fell back to the
       base "repeat(4, ...)" and squeezed every book card into ~85px. The APK
       accordion normally hides that, but it only re-runs when cards are
       re-rendered — resize into a phone width and the 4-col grid stays. Two
       columns is the readable floor when the accordion is not in play. */
    .student-page .catalog-grid:not(.apk-book-accordion) {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    }
    .student-page .catalog-grid.chapter-mode {
      grid-template-columns: 1fr !important;
    }
  }

  /* ============================================================
     MODERN REDESIGN v2 — colorful brand-rich UI
     ============================================================ */
  .student-page {
    background:
      radial-gradient(circle at 12% 8%, rgba(207, 41, 109, 0.10), transparent 30%),
      radial-gradient(circle at 88% 92%, rgba(234, 131, 0, 0.10), transparent 32%),
      linear-gradient(160deg, #f5f7fb 0%, #eef3fb 100%) !important;
  }
  .student-page .dashboard-shell {
    background: transparent !important;
  }

  /* Sidebar: deeper gradient with subtle pink edge */
  .student-page .sidebar-panel {
    background: linear-gradient(180deg, #1f3559 0%, #14223e 100%) !important;
    border-right: 1px solid rgba(207, 41, 109, 0.18) !important;
    box-shadow: 4px 0 24px rgba(15, 23, 42, 0.08) !important;
  }
  .student-page .sidebar-title {
    font-family: 'Sora', 'Nunito', sans-serif !important;
    font-weight: 700 !important;
    letter-spacing: 0.2px !important;
  }

  /* Hero workspace bar: vivid gradient hero */
  .student-page .workspace-bar {
    background: linear-gradient(135deg, #29416d 0%, #3a5891 45%, #cf296d 100%) !important;
    color: #ffffff !important;
    padding: 1.6rem 1.8rem !important;
    border-radius: 24px !important;
    margin: 1rem !important;
    box-shadow: 0 18px 40px rgba(41, 65, 109, 0.25), 0 4px 10px rgba(207, 41, 109, 0.18) !important;
    position: relative;
    overflow: hidden;
  }
  .student-page .workspace-bar::before {
    content: '';
    position: absolute;
    top: -40%;
    right: -10%;
    width: 320px;
    height: 320px;
    background: radial-gradient(circle, rgba(244, 197, 66, 0.22), transparent 60%);
    pointer-events: none;
  }
  .student-page .workspace-bar::after {
    content: '';
    position: absolute;
    bottom: -50%;
    left: 30%;
    width: 260px;
    height: 260px;
    background: radial-gradient(circle, rgba(234, 131, 0, 0.20), transparent 65%);
    pointer-events: none;
  }
  .student-page .workspace-title {
    color: #ffffff !important;
    font-family: 'Sora', 'Nunito', sans-serif !important;
    font-size: 1.75rem !important;
    font-weight: 800 !important;
    letter-spacing: -0.3px !important;
    text-shadow: 0 2px 8px rgba(0,0,0,0.18) !important;
  }
  .student-page .workspace-art {
    border: 3px solid rgba(255,255,255,0.35) !important;
    box-shadow: 0 10px 24px rgba(0,0,0,0.25) !important;
  }
  .student-page .dashboard-home-btn {
    background: rgba(255,255,255,0.18) !important;
    color: #ffffff !important;
    border: 1px solid rgba(255,255,255,0.35) !important;
    backdrop-filter: blur(8px);
    border-radius: 12px !important;
    font-weight: 700 !important;
    transition: all 0.2s ease !important;
  }
  .student-page .dashboard-home-btn:hover {
    background: rgba(255,255,255,0.28) !important;
    transform: translateY(-1px);
  }

  /* Section headings */
  .student-page .section-title,
  .student-page .panel-title,
  .student-page h2 {
    font-family: 'Sora', 'Nunito', sans-serif !important;
    color: #29416d !important;
    font-weight: 800 !important;
    letter-spacing: -0.2px !important;
  }

  /* The next-lesson card is navy, so the navy heading colour above would
     leave its title unreadable. */
  .student-page .role-learner-hero h2 { color: #fff !important; }
  .student-page .role-learner-hero p { color: #c6d0e2; }

  /* Activity catalog cards */
  .student-page .catalog-grid {
    padding: 0 1rem 1rem !important;
    gap: 1.25rem !important;
  }
  .student-page .library-item {
    background: #ffffff !important;
    border-radius: 22px !important;
    border: 1px solid rgba(41, 65, 109, 0.06) !important;
    box-shadow: 0 8px 22px rgba(41, 65, 109, 0.07), 0 1px 3px rgba(41, 65, 109, 0.04) !important;
    position: relative;
    transition: transform 0.28s ease, box-shadow 0.28s ease !important;
  }
  .student-page .library-item::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, #cf296d, #ea8300, #f4c542);
    opacity: 0.85;
    border-radius: 22px 22px 0 0;
  }
  .student-page .library-item[role="button"]:hover {
    transform: translateY(-5px) !important;
    box-shadow: 0 22px 42px rgba(41, 65, 109, 0.16), 0 5px 12px rgba(207, 41, 109, 0.10) !important;
  }
  .student-page .library-item.locked {
    opacity: 0.65;
    filter: saturate(0.6);
  }
  .student-page .library-item.locked::before {
    background: linear-gradient(90deg, #94a3b8, #64748b) !important;
  }

  /* Status pills */
  .student-page .status-pill {
    border-radius: 999px !important;
    padding: 4px 12px !important;
    font-weight: 700 !important;
    font-size: 0.75rem !important;
    letter-spacing: 0.2px !important;
  }
  .student-page .status-pill.completed {
    background: linear-gradient(135deg, #d1fae5, #a7f3d0) !important;
    color: #065f46 !important;
  }
  .student-page .status-pill.pending {
    background: linear-gradient(135deg, #fef3c7, #fde68a) !important;
    color: #92400e !important;
  }
  .student-page .status-pill.rejected {
    background: linear-gradient(135deg, #fecaca, #fca5a5) !important;
    color: #991b1b !important;
  }

  /* Panel/Widget cards softer */
  .student-page .panel-card,
  .student-page .section-card,
  .student-page .widget-card {
    background: #ffffff !important;
    border-radius: 22px !important;
  }

  /* Buttons inside cards */
  .student-page .btn-primary,
  .student-page button.btn-primary {
    background: linear-gradient(135deg, #cf296d 0%, #ea8300 100%) !important;
    border: none !important;
    color: #ffffff !important;
    font-weight: 700 !important;
    border-radius: 12px !important;
    box-shadow: 0 6px 16px rgba(207, 41, 109, 0.25) !important;
    transition: transform 0.2s ease, box-shadow 0.2s ease !important;
  }
  .student-page .btn-primary:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 22px rgba(207, 41, 109, 0.35) !important;
  }

  /* Mobile spacing */
  @media (max-width: 767px) {
    .student-page .workspace-bar { margin: 0.5rem !important; padding: 1.1rem 1.2rem !important; border-radius: 18px !important; }
    .student-page .workspace-title { font-size: 1.3rem !important; }
    .student-page .summary-strip { margin: 0 0.5rem 0.75rem !important; gap: 0.75rem !important; }
    .student-page .catalog-grid { padding: 0 0.5rem 0.75rem !important; gap: 0.75rem !important; }
  }

  /* Club styles — the house crest recolours itself per house at runtime. */
  .student-page .club-card { padding: 1.5rem !important; }
  /* Colour and ink are both overwritten from the student's house once it is
     known; what is here only shows for the instant before that happens. */
  .student-page .club-crest {
    display: flex; align-items: center; justify-content: center;
    font-size: 1.6rem; color: #fff;
    background: linear-gradient(135deg, #1E2D5A, #C99A6B);
  }
  .student-page .club-empty { text-align: center; padding: 2rem 1rem; }
  .student-page .club-empty-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
  .student-page .club-empty h4 { margin: 0 0 0.4rem; color: #1e2d5a; font-size: 1.05rem; }
  .student-page .club-empty p { color: #64748b; margin: 0 auto 1rem; max-width: 420px; font-size: 0.9rem; line-height: 1.6; }
  .student-page .club-empty-link { color: #cf296d; font-weight: 700; text-decoration: none; font-size: 0.9rem; }
  .student-page .club-empty-link:hover { text-decoration: underline; }

  .student-page .club-stat-row { display: flex; gap: 0.75rem; margin: 1rem 0; }
  .student-page .club-stat {
    flex: 1; background: #f8fafc; border: 1px solid #f1f5f9;
    border-radius: 12px; padding: 0.9rem 0.5rem; text-align: center;
  }
  .student-page .club-stat-value { display: block; font-size: 1.5rem; font-weight: 800; color: #1e2d5a; }
  .student-page .club-stat-label { display: block; font-size: 0.7rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }

  .student-page .club-shadow {
    background: #0f172a; color: #e2e8f0; border-radius: 12px;
    padding: 0.9rem 1.1rem; margin-bottom: 1.25rem;
  }
  .student-page .club-shadow-label { font-size: 0.68rem; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; display: block; }
  .student-page .club-shadow strong { display: block; margin: 2px 0 4px; font-size: 1rem; color: #fbbf24; }
  .student-page .club-shadow p { margin: 0; font-size: 0.82rem; line-height: 1.55; color: #cbd5e1; }

  /* The reflection composer. A tick is no longer one click: it opens this,
     and the credit is not requested until a sentence has been written. */
  .student-page .club-habit-item { display: flex; flex-direction: column; }
  .student-page .club-habit-item.is-open .club-habit { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
  .student-page .club-habit-composer {
    background: #fff; border: 1px solid #e2e8f0; border-top: none;
    border-radius: 0 0 12px 12px; padding: 0.8rem 0.9rem;
  }
  .student-page .club-habit-composer textarea {
    width: 100%; min-height: 78px; resize: vertical;
    border: 1px solid #e2e8f0; border-radius: 10px;
    padding: 0.6rem 0.7rem; font-family: inherit; font-size: 0.85rem;
    color: #1e2d5a; line-height: 1.55;
  }
  .student-page .club-habit-composer textarea:focus { outline: none; border-color: #cf296d; }
  .student-page .club-composer-foot { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.55rem; flex-wrap: wrap; }
  .student-page .club-composer-count { font-size: 0.72rem; font-weight: 800; color: #94a3b8; margin-right: auto; }
  .student-page .club-composer-count.is-ok { color: #16a34a; }
  .student-page .club-composer-btn {
    border: none; border-radius: 999px; padding: 0.45rem 1.05rem;
    font-family: inherit; font-size: 0.77rem; font-weight: 800; cursor: pointer;
  }
  .student-page .club-composer-btn.save { background: #cf296d; color: #fff; }
  .student-page .club-composer-btn.save:disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; }
  .student-page .club-composer-btn.ghost { background: #f1f5f9; color: #64748b; }

  /* House standings. Four rows, never more — this is the student's own
     school's houses, not a national table, so it never scrolls or paginates. */
  .student-page .club-standings { display: flex; flex-direction: column; gap: 0.45rem; }
  .student-page .club-stand-row {
    display: flex; align-items: center; gap: 0.7rem;
    padding: 0.6rem 0.8rem; border-radius: 10px;
    background: #f8fafc; border: 1px solid #f1f5f9;
  }
  .student-page .club-stand-row.is-mine {
    background: #fff; border-color: #cbd5e1;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.07);
  }
  .student-page .club-stand-rank { width: 1.4rem; text-align: center; font-weight: 800; font-size: 0.82rem; color: #94a3b8; }
  .student-page .club-stand-dot { width: 0.7rem; height: 0.7rem; border-radius: 50%; flex-shrink: 0; }
  .student-page .club-stand-name { flex: 1; min-width: 0; font-weight: 700; color: #1e2d5a; font-size: 0.88rem; }
  .student-page .club-stand-you {
    font-size: 0.6rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.6px; color: #64748b; background: #f1f5f9;
    padding: 2px 7px; border-radius: 999px;
  }
  .student-page .club-stand-pts { font-weight: 800; color: #1e2d5a; font-size: 0.9rem; white-space: nowrap; }
  .student-page .club-stand-pts span { font-size: 0.68rem; color: #94a3b8; font-weight: 700; margin-left: 2px; }

  /* Value Economy (module 3). Deliberately quieter than the habit list: a
     student does one of these now and then, and a panel shouting for daily
     attention would push the daily habits down the page. */
  .student-page .ve-list { display: flex; flex-direction: column; gap: 0.5rem; }
  .student-page .ve-item { display: flex; flex-direction: column; }
  .student-page .ve-row {
    display: flex; align-items: center; gap: 0.7rem;
    padding: 0.75rem 0.9rem; border-radius: 12px;
    background: #f8fafc; border: 1px solid #e2e8f0;
    cursor: pointer; width: 100%; text-align: left;
    transition: transform 0.15s, border-color 0.15s;
  }
  .student-page .ve-row:hover { transform: translateX(3px); border-color: #cbd5e1; }
  .student-page .ve-row.is-open { border-color: #cf296d; background: #fff; }
  .student-page .ve-dot { width: 0.62rem; height: 0.62rem; border-radius: 50%; flex-shrink: 0; }
  .student-page .ve-names { flex: 1; min-width: 0; }
  .student-page .ve-name { font-weight: 700; color: #1e2d5a; font-size: 0.9rem; }
  /* The Urdu name is not decoration — the Council and many families read it
     first, so it sits with the English rather than behind a toggle. */
  .student-page .ve-name-ur { font-size: 0.82rem; color: #475569; direction: rtl; text-align: right; }
  .student-page .ve-pts {
    font-weight: 800; font-size: 0.8rem; color: #0f5e55;
    background: #ecfdf5; border-radius: 999px; padding: 3px 9px; white-space: nowrap;
  }
  .student-page .ve-composer {
    border: 1px solid #e2e8f0; border-top: none;
    border-radius: 0 0 12px 12px; padding: 0.8rem 0.9rem; background: #fff;
  }
  .student-page .ve-composer textarea {
    width: 100%; min-height: 84px; resize: vertical;
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.6rem 0.7rem;
    font-size: 0.88rem; line-height: 1.55; font-family: inherit; color: #1e293b;
  }
  .student-page .ve-composer textarea:focus { outline: none; border-color: #cf296d; }
  .student-page .ve-composer-foot { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.55rem; flex-wrap: wrap; }
  .student-page .ve-count { font-size: 0.72rem; font-weight: 800; color: #94a3b8; margin-right: auto; }
  .student-page .ve-count.is-ok { color: #16a34a; }
  .student-page .ve-btn {
    border: none; border-radius: 999px; padding: 0.42rem 1rem;
    font-size: 0.8rem; font-weight: 800; cursor: pointer;
  }
  .student-page .ve-btn.save { background: #cf296d; color: #fff; }
  .student-page .ve-btn.save:disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; }
  .student-page .ve-btn.ghost { background: #f1f5f9; color: #64748b; }

  .student-page .ve-mine { margin-top: 0.9rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .student-page .ve-mine-row {
    display: flex; align-items: center; gap: 0.6rem;
    padding: 0.55rem 0.8rem; border-radius: 10px;
    background: #f8fafc; border: 1px solid #e2e8f0; font-size: 0.84rem;
  }
  .student-page .ve-mine-row.is-approved { background: #f0fdf4; border-color: #bbf7d0; }
  .student-page .ve-mine-row.is-rejected { background: #fef2f2; border-color: #fecaca; }
  .student-page .ve-mine-name { flex: 1; min-width: 0; font-weight: 700; color: #1e2d5a; }
  .student-page .ve-mine-tag { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; white-space: nowrap; }
  .student-page .ve-mine-note { font-size: 0.78rem; color: #b91c1c; margin-top: 3px; line-height: 1.45; }

  /* A penalty the whole house paid. Sober rather than alarming — the point is
     that the house knows what happened, not that a child feels punished. */
  .student-page .ve-complaints { margin-top: 1.1rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .student-page .ve-complaint {
    padding: 0.7rem 0.9rem; border-radius: 12px;
    background: #fffbeb; border: 1px solid #fde68a;
  }
  .student-page .ve-complaint-head {
    display: flex; align-items: center; gap: 0.5rem;
    font-size: 0.72rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.5px; color: #92400e;
  }
  .student-page .ve-complaint-cost { margin-left: auto; white-space: nowrap; }
  .student-page .ve-complaint p { margin: 0.35rem 0 0; font-size: 0.84rem; color: #78350f; line-height: 1.55; }

  .student-page .club-subhead { margin: 0 0 0.25rem; font-size: 1rem; color: #1e2d5a; }
  .student-page .club-subhead span { font-weight: 500; color: #94a3b8; font-size: 0.82rem; }
  .student-page .club-hint { margin: 0 0 0.9rem; font-size: 0.82rem; color: #64748b; line-height: 1.55; }
  .student-page .club-habit-list { display: flex; flex-direction: column; gap: 0.6rem; }

  .student-page .club-habit {
    display: flex; align-items: center; gap: 0.9rem;
    padding: 0.85rem 1rem; border-radius: 12px;
    background: #f8fafc; border: 1px solid #e2e8f0;
    cursor: pointer; transition: transform 0.15s, border-color 0.15s;
    text-align: left; width: 100%;
  }
  .student-page .club-habit:hover:not(:disabled) { transform: translateX(3px); border-color: #cbd5e1; }
  .student-page .club-habit:disabled { cursor: default; }
  .student-page .club-habit-box {
    flex: 0 0 24px; height: 24px; border-radius: 7px;
    border: 2px solid #cbd5e1; background: #fff;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 0.7rem;
  }
  .student-page .club-habit-info { flex: 1; min-width: 0; }
  .student-page .club-habit-name { font-weight: 700; color: #1e2d5a; font-size: 0.92rem; }
  .student-page .club-habit-desc { font-size: 0.78rem; color: #64748b; line-height: 1.45; }
  .student-page .club-habit-tag { font-size: 0.68rem; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; }

  .student-page .club-habit.is-pending { background: #fffbeb; border-color: #fde68a; }
  .student-page .club-habit.is-pending .club-habit-box { border-color: #f59e0b; background: #f59e0b; }
  .student-page .club-habit.is-pending .club-habit-tag { color: #b45309; }
  .student-page .club-habit.is-approved { background: #f0fdf4; border-color: #bbf7d0; }
  .student-page .club-habit.is-approved .club-habit-box { border-color: #16a34a; background: #16a34a; }
  .student-page .club-habit.is-approved .club-habit-tag { color: #15803d; }
  .student-page .club-habit.is-rejected { background: #fef2f2; border-color: #fecaca; }
  .student-page .club-habit.is-rejected .club-habit-box { border-color: #dc2626; background: #dc2626; }
  .student-page .club-habit.is-rejected .club-habit-tag { color: #b91c1c; }
  .student-page .club-habit-note {
    font-size: 0.75rem; color: #b91c1c; margin-top: 3px; font-style: italic;
  }

  /* Leaderboard styles */
  .student-page .leaderboard-card {
    padding: 1.5rem !important;
  }
  .student-page .lb-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.8rem 1rem;
    border-radius: 12px;
    background: #f8fafc;
    margin-bottom: 0.5rem;
    border: 1px solid #f1f5f9;
    transition: transform 0.2s;
  }
  .student-page .lb-item:hover {
    transform: translateX(4px);
    background: #f1f5f9;
  }
  .student-page .lb-item.is-me {
    background: linear-gradient(to right, rgba(207, 41, 109, 0.05), transparent);
    border-left: 3px solid #cf296d;
    border-color: rgba(207, 41, 109, 0.1);
  }
  .student-page .lb-rank {
    width: 28px;
    font-weight: 800;
    font-size: 1.1rem;
    color: #94a3b8;
    text-align: center;
  }
  .student-page .lb-rank.gold { color: #f59e0b; font-size: 1.3rem; }
  .student-page .lb-rank.silver { color: #94a3b8; font-size: 1.2rem; }
  .student-page .lb-rank.bronze { color: #b45309; font-size: 1.1rem; }
  
  .student-page .lb-avatar {
    width: 40px; height: 40px; border-radius: 10px; object-fit: cover;
  }
  .student-page .lb-info {
    flex: 1; min-width: 0;
  }
  .student-page .lb-name {
    font-weight: 700; color: #1e293b; font-size: 0.95rem; margin: 0;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .student-page .lb-school {
    font-size: 0.75rem; color: #64748b; margin: 0;
  }
  .student-page .lb-points {
    font-weight: 800; color: #ea8300; font-size: 1rem;
    background: rgba(234, 131, 0, 0.1);
    padding: 0.2rem 0.6rem;
    border-radius: 8px;
  }

  .mobile-bottom-actions {
    display: none;
  }
  @media (max-width: 760px) {
    .sidebar-chip-actions {
      display: none !important;
    }
    /* The bar fixed to the bottom of the screen is the whole navigation on a
       phone -- all four sections plus Logout. Repeating any of it up here just
       spends the top of the screen saying the same thing twice, which is what
       left Logout showing in two places. So the sidebar keeps only identity:
       avatar, name, school. */
    .student-page .sidebar-nav,
    .student-page .sidebar-logout-btn {
      display: none !important;
    }
    .dashboard-main {
      padding-bottom: 74px !important;
    }
    .mobile-bottom-actions {
      display: flex;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: #ffffff;
      border-top: 1px solid rgba(0,0,0,0.06);
      box-shadow: 0 -4px 12px rgba(30,45,90,0.08);
      z-index: 1000;
      justify-content: space-around;
      align-items: center;
      padding: 10px 10px calc(10px + env(safe-area-inset-bottom)) 10px;
    }
    .mobile-action-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      background: transparent;
      border: none;
      color: #64748b;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .mobile-action-btn i {
      font-size: 18px;
      color: #1e293b;
      margin-bottom: 2px;
      padding: 6px;
      border-radius: 10px;
      background: #f1f5f9;
    }
    .mobile-action-btn.logout i {
      color: #ffffff;
      background: #dc2626;
    }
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

<div class="student-page">
  <div id="studentDashboardView" class="dashboard-shell d-none">
    <aside class="sidebar-panel">
      <!-- Profile at top -->
      <div class="sidebar-profile-top">
        <div class="sidebar-brand-art" id="studentAvatarClickArea" title="Click to change photo" role="button" tabindex="0" style="position:relative; cursor:pointer; overflow:visible;">
          <img id="studentProfilePreview" src="/kidba_assets/img/3d_student.png" alt="Student profile" style="border-radius:50%; width:100%; height:100%; object-fit:cover;">
          <div class="sidebar-cam-badge"><i class="fas fa-camera"></i></div>
          <input id="studentProfileFileInput" type="file" accept="image/*" style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10;">
        </div>
        <span class="sidebar-title" id="sidebarProfileName">Student Name</span>
        <span class="sidebar-school" id="sidebarSchoolName"></span>
      </div>

      <!-- Nav items -->
      <ul class="sidebar-nav">
        <li class="active" data-section="overview" role="button" tabindex="0"><span class="nav-badge overview"><i class="fas fa-chart-pie"></i></span><span>Overview</span></li>
        <li data-section="books" role="button" tabindex="0"><span class="nav-badge books"><i class="fas fa-book-open"></i></span><span>Books</span></li>
        <li data-section="progress" role="button" tabindex="0"><span class="nav-badge progress"><i class="fas fa-star"></i></span><span>Progress</span></li>
        <li data-section="club" role="button" tabindex="0"><span class="nav-badge club" style="background: linear-gradient(135deg, #1E2D5A, #C99A6B); color:#fff;"><i class="fas fa-shield-halved"></i></span><span>My Club</span></li>
        <li data-section="rankings" role="button" tabindex="0"><span class="nav-badge reports"><i class="fas fa-medal"></i></span><span>Rankings</span></li>
        <li data-section="parent-gate" id="parentGateSidebarBtn" role="button" tabindex="0"><span class="nav-badge parent" style="background: linear-gradient(135deg, #243d6b, #cf296d); color:#fff;"><i class="fas fa-user-shield"></i></span><span>Parent Area</span></li>
        <!-- Family logins only: the way back to the other children. Hidden for
             a legacy student account, which has nowhere to switch to. -->
        <!-- Schools with a wall turned on: the class's posts are one click
             away. A plain link, not a section, because the wall is its own page. -->
        <li id="schoolWallSidebarBtn" role="link" tabindex="0" style="display:none;" onclick="window.location.href='/school-wall'"><span class="nav-badge parent" style="background: linear-gradient(135deg, #ea8300, #cf296d); color:#fff;"><i class="fas fa-school"></i></span><span>School Wall</span></li>
        <li id="familySwitchSidebarBtn" role="button" tabindex="0" style="display:none;" onclick="handleFamilySwitch()"><span class="nav-badge parent" style="background: linear-gradient(135deg, #1f7d59, #7cc47f); color:#fff;"><i class="fas fa-users"></i></span><span>Switch child</span></li>
      </ul>

      <!-- Red Logout button at bottom -->
      <button class="sidebar-logout-btn" type="button" onclick="logoutStudent()">
        <i class="fas fa-sign-out-alt"></i>
        <span>LOGOUT</span>
      </button>
    </aside>

    <div class="dashboard-main">

      <section class="surface-card role-learner-hero" id="learnerNextLesson" hidden>
        <img id="learnerNextCover" alt="" width="88" height="118" hidden>
        <div>
          <span class="role-overview-kicker" id="learnerNextBook"></span>
          <h2 id="learnerNextTitle">My learning journey</h2>
          <p id="learnerNextProgress"></p>
          <a class="role-primary-action" id="learnerNextAction" href="#studentBooksSection">Browse books</a>
        </div>
      </section>
      <section class="surface-card role-overview-card" id="learnerFeedback" hidden>
        <h2>Teacher feedback</h2>
        <p id="learnerFeedbackNote"></p>
        <a id="learnerFeedbackLesson" class="role-secondary-action">Open lesson</a>
      </section>

      <div id="championsBoard" class="champions-board" style="display:none">
        <div class="champions-header">
          <h3>🏆 Champions Board</h3>
          <p>Top 3 learners win exclusive gifts from Imaan & Akhlaq!</p>
        </div>
        <div id="championsPodium" class="champions-podium">
          <div class="champions-loading"><i class="fas fa-spinner fa-spin"></i> Loading champions...</div>
        </div>
        <div class="champions-gift-banner">
          <p><span class="gift-icon">🎁</span> Top 3 champions will receive <strong>exclusive gifts</strong> from Imaan & Akhlaq! Keep earning points to claim your spot!</p>
        </div>
      </div>

      <!-- The "School Dashboard" banner that used to sit here is gone. It
           spent a full-width card on the school name plus a Home button that
           duplicated the one in the bottom bar. The school name now sits under
           the student's name in the sidebar; see #sidebarSchoolName. -->

      <!-- Three numbers, drawn the same way here as on every other dashboard
           (.ds-stat, see dashboard-ui.css). They used to be full-bleed
           gradient tiles carrying a 3D thumbnail and a sentence explaining the
           number; the sentence said what the Journey Status card below already
           says, so it is gone rather than repeated. -->
      <div class="ds-stats" id="studentOverviewSection">
        <div class="ds-stat is-accent" data-section="books" role="button" tabindex="0">
          <span class="ds-stat-icon"><i class="fas fa-star"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Total Points</span>
            <strong class="ds-stat-value" id="starsValue">0</strong>
          </span>
        </div>

        <div class="ds-stat is-positive" data-section="progress" role="button" tabindex="0">
          <span class="ds-stat-icon"><i class="fas fa-book-open"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Chapters Done</span>
            <strong class="ds-stat-value" id="studentCompletedCount">0</strong>
          </span>
        </div>

        <div class="ds-stat is-warning" data-section="progress" role="button" tabindex="0">
          <span class="ds-stat-icon"><i class="fas fa-hourglass-half"></i></span>
          <span class="ds-stat-body">
            <span class="ds-stat-label">Pending Review</span>
            <strong class="ds-stat-value" id="studentPendingReviewCount">0</strong>
          </span>
        </div>
      </div>

      <div class="student-grid">
        <section class="surface-card" id="studentBooksSection">
          <!-- One heading, not two. There used to be a "Book Library" header
               with a sentence under it, and directly beneath it a second
               heading saying "Choose a Book" with the same sentence reworded.
               #currentBookTitle is the live one — JS swaps it for the book's
               name once a book is opened — so it is the one that stays. -->
          <div class="toolbar-block">
            <div class="toolbar-info">
              <h3 id="currentBookTitle" class="ds-title">Choose a Book</h3>
              <p id="currentBookSubtitle" class="ds-caption">Open a book to see its chapters.</p>
            </div>
            <button class="dashboard-ghost-btn d-none" id="backToBooksBtn" type="button"><i class="fas fa-arrow-left"></i><span>Back to Books</span></button>
          </div>

          <div id="activitiesRoot" class="catalog-grid">
            <div class="library-item skeleton-card"></div>
            <div class="library-item skeleton-card"></div>
            <div class="library-item skeleton-card"></div>
          </div>
        </section>

        <aside class="surface-card progress-card" id="studentProgressSection">
          <div class="section-header">
            <div class="section-heading">
              <div>
                <h3>Journey Status</h3>
              </div>
            </div>
          </div>

          <div class="journey-stack">
            <div class="journey-item">
              <span class="journey-icon unlocked"><i class="fas fa-unlock"></i></span>
              <div class="journey-copy">
                <strong>Unlocked Access</strong>
              </div>
              <span class="journey-value" id="studentUnlockedCount">0</span>
            </div>

            <div class="journey-item">
              <span class="journey-icon approved"><i class="fas fa-check-double"></i></span>
              <div class="journey-copy">
                <strong>Teacher Approved</strong>
              </div>
              <span class="journey-value" id="studentApprovedCount">0</span>
            </div>

            <div class="journey-item" id="studentPendingParentRow">
              <span class="journey-icon parent"><i class="fas fa-house-user"></i></span>
              <div class="journey-copy">
                <strong>Waiting For Parent</strong>
              </div>
              <span class="journey-value" id="studentPendingParentCount">0</span>
            </div>

            <div class="journey-item" id="studentPendingTeacherRow">
              <span class="journey-icon teacher"><i class="fas fa-user-check"></i></span>
              <div class="journey-copy">
                <strong>Waiting For Teacher</strong>
                <span>Parent-cleared chapters still awaiting teacher approval.</span>
              </div>
              <span class="journey-value" id="studentPendingTeacherCount">0</span>
            </div>
          </div>

          <div class="journey-note" id="studentJourneyStatus">Complete a chapter task to keep your next unlock moving forward.</div>
        </aside>

        <section class="surface-card club-card d-none" id="studentClubSection" style="margin-top: 1rem;">
          <div class="section-header">
            <div class="section-heading">
              <div class="section-asset club-crest" id="clubCrest">🛡️</div>
              <div>
                <h3 id="clubHouseName">My Club</h3>
                <p id="clubHouseMotto">Every student is a Naseer — a protector of their community.</p>
              </div>
            </div>
            <span class="section-chip" id="clubTierChip"><i class="fas fa-seedling"></i> Junior Naseer</span>
          </div>

          <!-- Two different situations, and they need different answers. A
               school student waits for their school. A self-study member has
               nobody to wait for, and telling them to ask a teacher they do
               not have is how they left and never came back. -->
          <div id="clubNoHouse" class="club-empty d-none">
            <div class="club-empty-icon">🏠</div>
            <h4>You have not joined a house yet</h4>
            <p id="clubNoHouseText">Your school decides which house you belong to — Sidq, Amanah, Rahmah or Adl. Ask your teacher to add you, and your daily habits will appear here.</p>
            <button type="button" class="club-composer-btn save d-none" id="clubTakeQuizBtn" onclick="window.openHouseQuiz()">
              Find my house
            </button>
            <a class="club-empty-link" href="/club">Read about the four houses</a>
          </div>

          <div id="clubBody" class="d-none">
            <div class="club-stat-row">
              <div class="club-stat">
                <span class="club-stat-value" id="clubVcValue">0</span>
                <span class="club-stat-label">Value Credits</span>
              </div>
              <div class="club-stat">
                <span class="club-stat-value" id="clubApprovedValue">0</span>
                <span class="club-stat-label">Habits approved</span>
              </div>
              <div class="club-stat">
                <span class="club-stat-value" id="clubPendingValue">0</span>
                <span class="club-stat-label">Waiting for mentor</span>
              </div>
            </div>

            <div class="club-shadow" id="clubShadowBox">
              <span class="club-shadow-label">Your house fights</span>
              <strong id="clubShadowName">—</strong>
              <p id="clubShadowDesc"></p>
            </div>

            <h4 class="club-subhead"><i class="fas fa-calendar-day"></i> Today's habits <span id="clubTodayLabel"></span></h4>
            <p class="club-hint">Tap a habit once you have actually done it, and write what you did in a sentence or two. Your mentor reads it, and only then do the credits land.</p>
            <div id="clubHabitList" class="club-habit-list">
              <div style="text-align:center; color:#64748b; padding:1.5rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
            </div>

            <h4 class="club-subhead" style="margin-top:1.6rem;"><i class="fas fa-hand-holding-heart"></i> Value Credits</h4>
            <p class="club-hint">Bigger acts, worth more than a daily habit. Choose what you did, write what happened, and the Values Council decides what it is worth.</p>
            <div id="veCategoryList" class="ve-list">
              <div style="text-align:center; color:#64748b; padding:1.25rem;"><i class="fas fa-spinner fa-spin"></i></div>
            </div>
            <div id="veMine" class="ve-mine"></div>

            <h4 class="club-subhead" style="margin-top:1.6rem;"><i class="fas fa-ranking-star"></i> House standings</h4>
            <p class="club-hint" id="clubStandHint">Every credit your mentor approves lifts your whole house, not just you.</p>
            <div id="clubStandings" class="club-standings">
              <div style="text-align:center; color:#64748b; padding:1.25rem;"><i class="fas fa-spinner fa-spin"></i></div>
            </div>

            <!-- Only rendered when the house actually has a complaint against
                 it. A house that loses points has to be told what for. -->
            <div id="veComplaints" class="ve-complaints d-none"></div>
          </div>
        </section>

        <section class="surface-card leaderboard-card d-none" id="studentRankingsSection">
          <div class="section-header">
            <div class="section-heading">
              <div>
                <h3>Global Rankings</h3>
                <p>Top 30 performing learners globally. Keep learning to climb the leaderboard!</p>
              </div>
            </div>
            <span class="section-chip"><i class="fas fa-globe"></i> Global Top 30</span>
          </div>
          <div id="globalLeaderboardList" style="margin-top: 1rem;">
            <div style="text-align: center; color: #64748b; padding: 2rem;"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
          </div>
        </section>
        <section class="surface-card parent-control-card d-none" id="studentParentSection" style="margin-top: 1rem;">
          <!-- Active Parent Banner -->
          <div class="parent-mode-banner">
            <strong><i class="fas fa-shield-alt"></i> Parent Mode Active (Auto-locks in 5 min inactivity)</strong>
            <button class="parent-mode-lock-btn" type="button" onclick="window.lockParentMode('Parent Mode Locked')">
              <i class="fas fa-lock"></i> Lock Parent Area
            </button>
          </div>

          <div class="section-header">
            <div class="section-heading">
              <div>
                <h3>Parent Dashboard &amp; Analytics</h3>
                <p>Monitor your child's learning trajectory, review submitted activities, and track stars.</p>
              </div>
            </div>
          </div>

          <!-- Parent Summary Metrics -->
          <div class="ds-stats" style="margin: 1rem 0;">
            <div class="ds-stat is-accent">
              <span class="ds-stat-icon"><i class="fas fa-star"></i></span>
              <span class="ds-stat-body">
                <span class="ds-stat-label">Stars Earned</span>
                <strong class="ds-stat-value" id="pgParentStarsValue">0</strong>
              </span>
            </div>

            <div class="ds-stat is-positive">
              <span class="ds-stat-icon"><i class="fas fa-book-open"></i></span>
              <span class="ds-stat-body">
                <span class="ds-stat-label">Chapters Done</span>
                <strong class="ds-stat-value" id="pgParentCompletedCount">0</strong>
              </span>
            </div>

            <div class="ds-stat is-warning">
              <span class="ds-stat-icon"><i class="fas fa-hourglass-half"></i></span>
              <span class="ds-stat-body">
                <span class="ds-stat-label">Awaiting Review</span>
                <strong class="ds-stat-value" id="pgParentPendingCount">0</strong>
              </span>
            </div>
          </div>

          <!-- Chapter-by-chapter record. Read-only: parents no longer approve
               anything, they follow what the teacher said. -->
          <div style="background: #ffffff; border-radius: 16px; padding: 1.2rem; border: 1px solid #dce6f1;">
            <h4 style="font-family:'Sora', sans-serif; margin-top:0; color:#1b2942;"><i class="fas fa-clipboard-check" style="color:#cf296d;"></i> Chapters &amp; Teacher Feedback</h4>
            <div id="pgParentApprovalList" style="margin-top: 0.8rem;">
              <p style="color:#6f7f96; font-size:0.85rem; font-style:italic;"><i class="fas fa-spinner fa-spin"></i> Loading your child's work...</p>
            </div>
          </div>

          <!-- Parent Settings / PIN Update -->
          <div style="margin-top: 1rem; background: #ffffff; border-radius: 16px; padding: 1.2rem; border: 1px solid #dce6f1; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem;">
            <div>
              <h5 style="font-family:'Sora', sans-serif; margin:0; font-size:0.95rem; color:#1b2942;"><i class="fas fa-cog" style="color:#243d6b;"></i> Parent Security Settings</h5>
              <span style="font-size:0.78rem; color:#6f7f96;">Change your 4-digit PIN.</span>
            </div>
            <button type="button" class="dashboard-home-btn" style="background:#243d6b !important; border:none;" onclick="window.handleParentGateClick()">
              <i class="fas fa-key"></i> <span>Change PIN</span>
            </button>
          </div>
        </section>
      </div>

      <div id="errorState" class="surface-card error-card d-none">
        <i class="fas fa-exclamation-triangle fa-3x" style="color:#ea8300;"></i>
        <h3>We could not load your dashboard</h3>
        <p>Please refresh the page or try again in a moment.</p>
        <p id="errorDetailsText"></p>
        <button class="dashboard-ghost-btn" type="button" onclick="location.reload()"><i class="fas fa-rotate-right"></i><span>Try Again</span></button>
      </div>
    </div>
    
    <div class="mobile-bottom-actions">
      <button class="mobile-action-btn" type="button" onclick="window.switchStudentSection('overview', false)">
        <i class="fas fa-chart-pie"></i>
        <span>Overview</span>
      </button>
      <button class="mobile-action-btn" type="button" onclick="window.switchStudentSection('books', false)">
        <i class="fas fa-book-open"></i>
        <span>Books</span>
      </button>
      <button class="mobile-action-btn" type="button" onclick="window.switchStudentSection('progress', false)">
        <i class="fas fa-star"></i>
        <span>Progress</span>
      </button>
      <button class="mobile-action-btn" type="button" onclick="window.switchStudentSection('club', false)">
        <i class="fas fa-shield-halved"></i>
        <span>Club</span>
      </button>
      <button class="mobile-action-btn" type="button" onclick="window.switchStudentSection('rankings', false)">
        <i class="fas fa-medal"></i>
        <span>Rankings</span>
      </button>
      <button class="mobile-action-btn parent-gate-mobile" id="parentGateMobileBtn" type="button" onclick="window.switchStudentSection('parent-gate', false)">
        <i class="fas fa-user-shield" style="color: #ffffff; background: linear-gradient(135deg, #243d6b, #cf296d);"></i>
        <span>Parent Area</span>
      </button>

      <button class="mobile-action-btn" id="schoolWallMobileBtn" type="button" style="display:none;" onclick="window.location.href='/school-wall'">
        <i class="fas fa-school"></i>
        <span>Wall</span>
      </button>

      <button class="mobile-action-btn logout" type="button" onclick="window.logoutStudent()">
        <i class="fas fa-sign-out-alt"></i>
        <span>Logout</span>
      </button>
    </div>
  </div>
</div>

${ParentGateModal()}
${HouseQuizModal()}

<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js";
  import { getAuth, connectAuthEmulator, onAuthStateChanged, signOut, setPersistence, browserLocalPersistence, indexedDBLocalPersistence } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js";
  import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, getDocs, enableIndexedDbPersistence } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";
  import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-storage.js";
  import { getFunctions, connectFunctionsEmulator, httpsCallable } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-functions.js";
  import { getDoc as _getDoc } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";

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


  // 'house' is in no client whitelist in the Firestore rules — the quiz result
  // is written by this callable and by nothing else, which is what stops a
  // member from sorting themselves into whichever house looks easiest.
  const callAssignHouseFromQuiz = httpsCallable(functions, 'assignHouseFromQuiz');

  // Enable Firestore offline persistence for faster initial loading
  enableIndexedDbPersistence(db).catch(function(err) {
    if (err.code == 'failed-precondition') {
      console.warn('[Student Dashboard] Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code == 'unimplemented') {
      console.warn('[Student Dashboard] The current browser does not support all of the features required to enable persistence');
    }
  });

  // Force persistent login (survives browser idle, refresh, tab close).
  // Try IndexedDB first (more reliable in some browsers), fallback to localStorage.
  setPersistence(auth, indexedDBLocalPersistence).catch(function () {
    return setPersistence(auth, browserLocalPersistence);
  }).catch(function (e) {
    console.warn('[Student Dashboard] Could not set auth persistence:', e && e.message);
  });

  const root = document.getElementById('activitiesRoot');
  const errorS = document.getElementById('errorState');
  const errorDetailsText = document.getElementById('errorDetailsText');
  const studentDashboardView = document.getElementById('studentDashboardView');
  const stars = document.getElementById('starsValue');
  const studentCompletedCount = document.getElementById('studentCompletedCount');
  const studentPendingReviewCount = document.getElementById('studentPendingReviewCount');
  const studentUnlockedCount = document.getElementById('studentUnlockedCount');
  const studentApprovedCount = document.getElementById('studentApprovedCount');
  const studentPendingParentCount = document.getElementById('studentPendingParentCount');
  const studentPendingTeacherCount = document.getElementById('studentPendingTeacherCount');
  const studentJourneyStatus = document.getElementById('studentJourneyStatus');
  const studentSchoolTag = document.getElementById('studentSchoolTag');
  const studentJourneyNote = document.getElementById('studentJourneyNote');
  const studentProfilePreview = document.getElementById('studentProfilePreview');
  const studentProfileMeta = document.getElementById('studentProfileMeta');
  const studentProfileAvatarTrigger = document.getElementById('studentAvatarClickArea');
  const studentProfileUploadBtn = document.getElementById('studentProfileManageBtn');
  const studentProfileFileInput = document.getElementById('studentProfileFileInput');
  const studentPendingParentRow = document.getElementById('studentPendingParentRow');
  const studentPendingTeacherRow = document.getElementById('studentPendingTeacherRow');
  const currentBookTitle = document.getElementById('currentBookTitle');
  const currentBookSubtitle = document.getElementById('currentBookSubtitle');

  const backToBooksBtn = document.getElementById('backToBooksBtn');

  let apiData = {};
  // acResolveIdentity / acRecall / acForget come from activeChild.ts.
  ${raw(activeChildHelpersJS)}

  // CLUB_HOUSES / clubToday / clubLogId / clubTier come from clubData.ts.
  ${raw(clubHelpersJS)}

  // VALUE_CATEGORIES / valueCategory come from valueEconomy.ts. Names and
  // examples only — a live price always comes from /credit_categories.
  ${raw(valueEconomyHelpersJS)}

  // HOUSE_QUIZ comes from houseQuiz.ts with the answer key STRIPPED. The house
  // each option belongs to is deliberately not here: the scoring runs in the
  // assignHouseFromQuiz callable, so a child cannot read their way into the
  // house they fancy. A test pins that the mapping never reaches this page.
  ${raw(houseQuizHelpersJS)}

  // The learner whose dashboard this is.
  let currentStudent = null;
  // The account that is signed in. Identical to currentStudent on a legacy
  // student login; on a family login it is the parent, who owns no work of
  // their own but does own the Parent Area PIN.
  let accountProfile = null;
  let familyIdentity = null;
  let currentBookContext = null;
  let currentStudentSection = 'overview';
  let gameState = { points: 50, unlockedCount: 1, completed: [], parent_approved: [], teacher_approved: [] };

  const ALL_BOOKS = [
    { id: 'book1', title: 'Imaan & Akhlaaq - Book 1', cover: '/assets/covers/book1.jpg' },
    { id: 'book2', title: 'Imaan & Akhlaaq - Book 2', cover: '/assets/covers/book2.jpg' },
    { id: 'book3', title: 'Imaan & Akhlaaq - Book 3', cover: '/assets/covers/book3.jpg' },
    { id: 'book4', title: 'Imaan & Akhlaaq - Book 4', cover: '/assets/covers/book4.jpg' },
    { id: 'book5', title: 'Imaan & Akhlaaq - Book 5', cover: '/assets/covers/book5.jpg' },
    { id: 'book6', title: 'Imaan & Akhlaaq - Book 6', cover: '/assets/covers/book6.jpg' },
    { id: 'book7', title: 'Imaan & Akhlaaq - Book 7', cover: '/assets/covers/book7.jpg' }
  ];

  function showAccessOverlay(title, message) {
    if (document.getElementById('demoOverlay')) return;
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="demoOverlay" style="position:fixed; inset:0; background:rgba(30, 45, 90, 0.85); backdrop-filter:blur(8px); display:flex; justify-content:center; align-items:center; z-index:99999;">' +
        '<div style="background:white; padding:40px; border-radius:24px; text-align:center; max-width:420px; box-shadow:0 20px 40px rgba(0,0,0,0.3);">' +
          '<i class="fas fa-lock" style="font-size:3rem; color:#D63678; margin-bottom:20px;"></i>' +
          '<h3 style="font-family:Sora,sans-serif; color:#1E2D5A; margin:0 0 12px;">' + title + '</h3>' +
          '<p style="color:#64748b; margin-bottom:25px; font-weight:700; line-height:1.5;">' + message + '</p>' +
          '<button onclick="window.location.href=&quot;/auth&quot;" style="width:100%; padding:12px; background:#1E2D5A; color:white; border:none; border-radius:12px; font-weight:bold; cursor:pointer;">Go to Login</button>' +
        '</div>' +
      '</div>'
    );
  }

  function buildAvatarUrl(name) {
    return 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name || 'Student') + '&background=243d6b&color=fff';
  }

  function getLearnerTrackText() {
    if (!currentStudent) return 'Student dashboard';
    if (currentStudent.role === 'individual') return 'Independent learner';
    if (currentStudent.class_id) return 'Class ' + currentStudent.class_id + ' learner';
    return 'School learner';
  }

  function getProfileMetaText() {
    if (!currentStudent) return 'Tap the camera to update your dashboard photo.';
    return getLearnerTrackText() + ' - tap the camera to update your dashboard photo.';
  }

  function getCurrentPhotoUrl() {
    if (currentStudent && currentStudent.photoURL) return currentStudent.photoURL;
    return buildAvatarUrl(currentStudent && currentStudent.name ? currentStudent.name : 'Student');
  }

  function hydrateStudentHeader() {
    if (!currentStudent) return;

    const studentName = currentStudent.name || 'Student';
    const isIndividual = currentStudent.role === 'individual';
    const photoUrl = getCurrentPhotoUrl();

    // Class name logic
    let classLabel = '';
    if (isIndividual) {
      classLabel = 'Independent Learner';
    } else {
      let rawClass = String(currentStudent.class_name || currentStudent.class_id || '').trim();
      if (rawClass) {
        // Remove repeated "Class " words (e.g., "Class Class 2" -> "2")
        rawClass = rawClass.replace(/^(class\s*)+/ig, '').trim();
        // If it was just "Class", default to "Student"
        if (!rawClass) {
          classLabel = 'Student';
        } else {
          // Prepend "Class " unless it already has a rank word
          if (!/^(grade|year|level)\b/i.test(rawClass)) {
            classLabel = 'Class ' + rawClass;
          } else {
            classLabel = rawClass;
          }
        }
      } else {
        classLabel = 'Student';
      }
    }

    // The school name now lives under the student's name in the sidebar,
    // where the removed "School Dashboard" banner used to carry it. Guarded,
    // unlike the old line, which assumed its element always existed.
    const schoolNameText = currentStudent.school_name || (isIndividual ? 'Imaan & Akhlaq Academy' : 'Your School');
    const sidebarSchoolName = document.getElementById('sidebarSchoolName');
    if (sidebarSchoolName) sidebarSchoolName.textContent = schoolNameText;

    if (studentProfileMeta) studentProfileMeta.textContent = classLabel;
    if (studentProfilePreview) {
      studentProfilePreview.src = photoUrl;
      studentProfilePreview.alt = studentName + ' profile photo';
    }

    // Update sidebar with student name and class
    const sidebarPhoto = document.getElementById('sidebarProfilePhoto');
    const sidebarName = document.getElementById('sidebarProfileName');
    const sidebarMeta = document.getElementById('sidebarProfileMeta');
    if (sidebarPhoto) { sidebarPhoto.src = photoUrl; sidebarPhoto.alt = studentName; }
    if (sidebarName) sidebarName.textContent = studentName;
    if (sidebarMeta) sidebarMeta.textContent = classLabel;

    if (studentSchoolTag) {
      studentSchoolTag.innerHTML = isIndividual
        ? '<i class="fas fa-house"></i> Individual Learning Track'
        : '<i class="fas fa-graduation-cap"></i> Student Dashboard';
    }
    if (studentJourneyNote) {
      studentJourneyNote.textContent = isIndividual
        ? 'Independent learner mode is active. Complete tasks to unlock your next chapter.'
        : 'Track your books, unlock chapters and keep your progress moving.';
    }
  }

  function getAllChaptersInOrder() {
    const chapters = [];
    let absoluteOrderCounter = 1;

    ALL_BOOKS.forEach((book) => {
      if (apiData[book.id] && apiData[book.id].chapters) {
        let localOrder = 1;
        // Sort chapter keys numerically (chapter1, chapter2, ..., chapter10, chapter15)
        const sortedKeys = Object.keys(apiData[book.id].chapters).sort((a, b) => {
          const numA = parseInt(a.replace('chapter', ''), 10) || 0;
          const numB = parseInt(b.replace('chapter', ''), 10) || 0;
          return numA - numB;
        });
        sortedKeys.forEach((chapterKey) => {
          const chapterData = apiData[book.id].chapters[chapterKey];
          chapters.push({
            bId: book.id,
            cId: chapterKey,
            title: chapterData.title,
            stateId: chapterData.id || chapterKey,
            globalOrder: absoluteOrderCounter,
            bookOrder: localOrder
          });
          absoluteOrderCounter++;
          localOrder++;
        });
      }
    });

    return chapters;
  }

  function renderNextLesson(chapters) {
    if (!currentStudent || !chapters.length) return;
    const completed = new Set(gameState.completed || []);
    const next = chapters.find((chapter) => !completed.has(chapter.stateId) &&
      (chapter.bookOrder === 1 || chapter.globalOrder <= (gameState.unlockedCount || 1)));
    const book = next && ALL_BOOKS.find((item) => item.id === next.bId);
    const title = document.getElementById('learnerNextTitle');
    const cover = document.getElementById('learnerNextCover');
    const action = document.getElementById('learnerNextAction');
    document.getElementById('learnerNextLesson').hidden = false;
    document.getElementById('learnerNextBook').textContent = book ? book.title + ' · Chapter ' + next.bookOrder : 'My learning journey';
    title.textContent = next ? next.title : 'Explore your books';
    cover.hidden = !book;
    if (book) cover.src = book.cover;
    const done = chapters.filter((chapter) => completed.has(chapter.stateId)).length;
    document.getElementById('learnerNextProgress').textContent = done + ' of ' + chapters.length + ' chapters completed';
    action.textContent = next ? (done ? 'Continue lesson' : 'Start lesson') : 'Browse books';
    action.href = next ? 'activity.html?book=' + next.bId + '&chapter=' + next.cId : '#studentBooksSection';
  }

  function updateDashboardMetrics() {
    const allChapters = getAllChaptersInOrder();
    renderNextLesson(allChapters);
    const totalChapters = allChapters.length;
    const completedCount = (gameState.completed || []).length;
    const parentApprovedCount = (gameState.parent_approved || []).length;
    const teacherApprovedCount = (gameState.teacher_approved || []).length;
    const pendingParentCount = Math.max(completedCount - parentApprovedCount, 0);
    const pendingTeacherCount = Math.max(parentApprovedCount - teacherApprovedCount, 0);
    const pendingReviewCount = Math.max(completedCount - teacherApprovedCount, 0);
    const unlockedCount = totalChapters > 0 ? Math.min(gameState.unlockedCount || 1, totalChapters) : 0;
    const availablePoints = gameState.points || 0;

    stars.textContent = String(availablePoints);
    studentCompletedCount.textContent = String(completedCount);
    studentPendingReviewCount.textContent = String(pendingReviewCount);
    studentUnlockedCount.textContent = String(unlockedCount);
    studentApprovedCount.textContent = String(teacherApprovedCount);
    studentPendingParentCount.textContent = String(pendingParentCount);
    studentPendingTeacherCount.textContent = String(pendingTeacherCount);

    if (studentPendingParentRow) {
      studentPendingParentRow.classList.toggle('d-none', pendingParentCount === 0);
    }

    if (studentPendingTeacherRow) {
      studentPendingTeacherRow.classList.toggle('d-none', pendingTeacherCount === 0);
    }

    // There is no parent step and nothing to unlock with points for a paper
    // learner: the class does the chapter the teacher printed.
    if (isPaperLearner()) {
      if (studentPendingParentRow) studentPendingParentRow.classList.add('d-none');
      studentJourneyStatus.textContent = pendingReviewCount > 0
        ? 'Your teacher has ' + pendingReviewCount + ' of your sheets to approve.'
        : 'Do each activity on your paper sheet. Your teacher records it here.';
      return;
    }

    if (totalChapters === 0) {
      studentJourneyStatus.textContent = 'Books are loading. Your next chapter path will appear here shortly.';
      return;
    }

    if (unlockedCount >= totalChapters) {
      studentJourneyStatus.textContent = teacherApprovedCount >= totalChapters
        ? 'All current chapters are completed and approved. Great work keeping your journey clean.'
        : 'All currently available chapters are unlocked. Keep clearing reviews to stay ahead.';
      return;
    }

    if (availablePoints >= 50) {
      studentJourneyStatus.textContent = 'You already have enough points to unlock the next chapter in sequence.';
      return;
    }

    studentJourneyStatus.textContent = 'Earn ' + (50 - availablePoints) + ' more points to unlock your next chapter.';
  }

  function getStudentSectionTarget(section) {
    const topSection = document.getElementById('studentTopSection');
    const overviewSection = document.getElementById('learnerNextLesson');
    const booksSection = document.getElementById('studentBooksSection');
    const progressSection = document.getElementById('studentProgressSection');
    const studentRankingsSection = document.getElementById('studentRankingsSection');
    const studentParentSection = document.getElementById('studentParentSection');
    const studentClubSection = document.getElementById('studentClubSection');

    if (section === 'books') return booksSection || topSection;
    if (section === 'progress') return progressSection || topSection;
    if (section === 'rankings') return studentRankingsSection || topSection;
    if (section === 'club') return studentClubSection || topSection;
    if (section === 'parent-gate') return studentParentSection || topSection;
    return overviewSection || topSection;
  }

  // --- PARENT GATE CLIENT LOGIC & AUTO-LOCK TIMER ---
  // pgHashPin / pgIsValidPin / PG_AUTO_LOCK_MS come from parentGateService.ts.
  // They used to be typed out again right here while the service file sat
  // unimported, so the salt existed in two places and a change to either one
  // would have invalidated every stored PIN.
  ${raw(parentGateHelpersJS)}

  let isParentUnlocked = false;
  let parentInactivityTimer = null;

  function resetParentInactivityTimer() {
    if (!isParentUnlocked) return;
    if (parentInactivityTimer) clearTimeout(parentInactivityTimer);
    parentInactivityTimer = setTimeout(() => {
      window.lockParentMode('Parent Area auto-locked after ' + PG_AUTO_LOCK_MINUTES + ' minutes of inactivity.');
    }, PG_AUTO_LOCK_MS);
  }

  ['mousemove', 'keydown', 'touchstart', 'scroll', 'click'].forEach((evt) => {
    window.addEventListener(evt, resetParentInactivityTimer, { passive: true });
  });

  window.lockParentMode = (msg) => {
    isParentUnlocked = false;
    if (parentInactivityTimer) clearTimeout(parentInactivityTimer);
    const parentSection = document.getElementById('studentParentSection');
    if (parentSection) parentSection.classList.add('d-none');
    window.switchStudentSection('overview');
    if (msg) alert(msg);
  };

  window.closePgModal = (modalId) => {
    const m = document.getElementById(modalId);
    if (m) m.classList.remove('active');
  };

  // Which door the PIN is being asked for. The gate protects two things now:
  // the Parent Area, and leaving this child for a sibling.
  let pgPendingAction = 'parent-area';

  function pgOpenUnlockModal() {
    const unlockModal = document.getElementById('pgUnlockModal');
    if (!unlockModal) return;
    unlockModal.classList.add('active');
    const pinInp = document.getElementById('pgUnlockPinInput');
    if (pinInp) { pinInp.value = ''; pinInp.focus(); }
    const errEl = document.getElementById('pgUnlockError');
    if (errEl) errEl.style.display = 'none';
  }

  /**
   * Back to the family dashboard. Behind the PIN on purpose: without it a
   * child could walk into a sibling's work, which is the one thing a shared
   * family login has to prevent. It is still only a UI gate — anyone holding
   * the account password has everything either way.
   */
  window.handleFamilySwitch = () => {
    if (isParentUnlocked || !(pgConfig() && pgConfig().isConfigured)) {
      window.location.href = '/family';
      return;
    }
    pgPendingAction = 'switch-family';
    pgOpenUnlockModal();
  };

  window.handleParentGateClick = async () => {
    // The gate itself, not just the buttons in front of it: this is a global,
    // and the PIN it would ask for now belongs to the family dashboard.
    if (childBelongsToFamily()) return;

    pgPendingAction = 'parent-area';

    if (isParentUnlocked) {
      window.switchStudentSection('parent-gate');
      return;
    }

    if (pgConfig() && pgConfig().isConfigured) {
      const unlockModal = document.getElementById('pgUnlockModal');
      if (unlockModal) {
        unlockModal.classList.add('active');
        const pinInp = document.getElementById('pgUnlockPinInput');
        if (pinInp) { pinInp.value = ''; pinInp.focus(); }
        const errEl = document.getElementById('pgUnlockError');
        if (errEl) errEl.style.display = 'none';
      }
    } else {
      const setupModal = document.getElementById('pgSetupModal');
      if (setupModal) {
        setupModal.classList.add('active');
        const pinInp = document.getElementById('pgSetupPinInput');
        if (pinInp) { pinInp.value = ''; pinInp.focus(); }
        const errEl = document.getElementById('pgSetupError');
        if (errEl) errEl.style.display = 'none';
      }
    }
  };

  /**
   * The PIN belongs to the signed-in ACCOUNT, not to the learner.
   *
   * It was already written to auth.currentUser.uid but read back off
   * currentStudent. On a legacy login those are one document, so the mismatch
   * never showed. On a family login they are the parent and the child: the
   * PIN would save to the parent, be looked for on the child, and no PIN the
   * family typed would ever unlock the gate.
   */
  function pgConfig() {
    return (accountProfile && accountProfile.parentGate) || null;
  }

  async function pgSavePin(pin) {
    const config = {
      isConfigured: true,
      pinHash: await pgHashPin(pin),
      lastUnlockedAt: new Date().toISOString(),
      autoLockMinutes: PG_AUTO_LOCK_MINUTES
    };
    // The firestore rules self-update whitelist has to name 'parentGate' for
    // this to be allowed — it didn't, so every setup attempt failed with
    // permission-denied.
    await updateDoc(doc(db, 'users', auth.currentUser.uid), { parentGate: config });
    if (accountProfile) accountProfile.parentGate = config;
    if (currentStudent && currentStudent.uid === auth.currentUser.uid) currentStudent.parentGate = config;
  }

  function pgEnterParentMode() {
    isParentUnlocked = true;
    resetParentInactivityTimer();

    if (pgPendingAction === 'switch-family') {
      pgPendingAction = 'parent-area';
      window.location.href = '/family';
      return;
    }

    window.switchStudentSection('parent-gate');
  }

  window.submitPgSetup = async () => {
    const pinVal = (document.getElementById('pgSetupPinInput')?.value || '').trim();
    const errorEl = document.getElementById('pgSetupError');

    if (!pgIsValidPin(pinVal)) {
      if (errorEl) { errorEl.textContent = 'Please enter a valid 4-digit numeric PIN.'; errorEl.style.display = 'block'; }
      return;
    }

    if (errorEl) errorEl.style.display = 'none';
    try {
      await pgSavePin(pinVal);
      window.closePgModal('pgSetupModal');
      pgEnterParentMode();
    } catch (err) {
      console.error('Failed to setup Parent Gate:', err);
      if (errorEl) { errorEl.textContent = 'Error saving Parent Gate. Please retry.'; errorEl.style.display = 'block'; }
    }
  };

  window.submitPgUnlock = async () => {
    const pinVal = (document.getElementById('pgUnlockPinInput')?.value || '').trim();
    const errorEl = document.getElementById('pgUnlockError');
    const card = document.getElementById('pgUnlockCard');

    // Not an inline regex: this is a hono html\`\` template, which eats the
    // backslash in \\d and shipped /^d{4}$/ — a pattern matching four literal
    // "d"s, so no PIN could ever unlock the gate. pgIsValidPin lives in a plain
    // .ts file where the escape survives.
    if (!pgIsValidPin(pinVal)) {
      if (errorEl) { errorEl.textContent = 'Please enter all 4 digits of your PIN.'; errorEl.style.display = 'block'; }
      return;
    }

    const enteredHash = await pgHashPin(pinVal);
    const targetHash = pgConfig() ? pgConfig().pinHash : '';

    if (enteredHash === targetHash) {
      if (errorEl) errorEl.style.display = 'none';
      window.closePgModal('pgUnlockModal');
      pgEnterParentMode();
    } else {
      if (errorEl) { errorEl.textContent = 'Incorrect PIN. Try again.'; errorEl.style.display = 'block'; }
      if (card) {
        card.classList.add('pg-shake');
        setTimeout(() => card.classList.remove('pg-shake'), 400);
      }
    }
  };

  window.openPgForgotModal = () => {
    window.closePgModal('pgUnlockModal');
    const forgotModal = document.getElementById('pgForgotModal');
    if (!forgotModal) return;
    forgotModal.classList.add('active');

    const emailEl = document.getElementById('pgForgotAccountEmail');
    if (emailEl) emailEl.value = (auth.currentUser ? auth.currentUser.email : '') || '';
    const pwEl = document.getElementById('pgForgotPasswordInput');
    if (pwEl) { pwEl.value = ''; pwEl.focus(); }
    const pinEl = document.getElementById('pgForgotNewPinInput');
    if (pinEl) pinEl.value = '';
    const msg = document.getElementById('pgForgotMessage');
    if (msg) msg.style.display = 'none';
  };

  window.backToPgUnlock = () => {
    window.closePgModal('pgForgotModal');
    const unlockModal = document.getElementById('pgUnlockModal');
    if (unlockModal) unlockModal.classList.add('active');
  };

  function pgShowForgotMessage(text, ok) {
    const msgEl = document.getElementById('pgForgotMessage');
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.style.color = ok ? '#16a34a' : '#dc2626';
    msgEl.style.display = 'block';
  }

  // Previously this only printed "recovery details sent" — no mail was ever
  // sent and the PIN never changed, so a parent who forgot it was locked out
  // for good. Re-authenticating against the account password is a check
  // Firebase performs server-side and it needs no mail infrastructure.
  window.submitPgForgot = async () => {
    const password = document.getElementById('pgForgotPasswordInput')?.value || '';
    const newPin = (document.getElementById('pgForgotNewPinInput')?.value || '').trim();
    const btn = document.getElementById('pgForgotSubmitBtn');
    const card = document.getElementById('pgForgotCard');

    if (!password) return pgShowForgotMessage('Please enter your account password.', false);
    if (!pgIsValidPin(newPin)) return pgShowForgotMessage('New PIN must be exactly 4 digits.', false);

    const email = auth.currentUser ? auth.currentUser.email : '';
    if (!email) return pgShowForgotMessage('You appear to be signed out. Please sign in again.', false);

    if (btn) btn.disabled = true;
    pgShowForgotMessage('Verifying...', true);
    try {
      const { EmailAuthProvider, reauthenticateWithCredential } =
        await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js');
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password));

      await pgSavePin(newPin);
      window.closePgModal('pgForgotModal');
      pgEnterParentMode();
    } catch (err) {
      console.error('Parent PIN reset failed:', err);
      const code = err && err.code ? err.code : '';
      let msg = 'Could not reset the PIN. Please try again.';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = 'That password is not correct.';
        if (card) { card.classList.add('pg-shake'); setTimeout(() => card.classList.remove('pg-shake'), 400); }
      } else if (code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Please wait a few minutes and try again.';
      }
      pgShowForgotMessage(msg, false);
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  /**
   * Does this child have a parent with an account of their own?
   *
   * Keyed on the CHILD's record, not on who is signed in: a migrated student
   * whose own login has not been switched off yet still has a parent holding a
   * family account, and that parent belongs on /family rather than inside
   * their child's dashboard.
   */
  function childBelongsToFamily() {
    return Boolean(currentStudent && currentStudent.family_uid);
  }

  /**
   * A child who signs in with a roll number and a PIN (an organisation's
   * community school). Same dashboard, different way of working: the
   * activity is done on a printed sheet and the teacher records it, so there
   * is nothing to submit here and no parent account behind a Parent Area.
   * PAPER_WORKFLOW_PLAN.md; firestore.rules isPaperLearner.
   */
  function isPaperLearner() {
    return Boolean(currentStudent && currentStudent.roster_only === true);
  }

  /**
   * The Parent Area is the pre-family way in: a section inside the child's own
   * dashboard, behind a PIN. Once a family account exists, the parent has a
   * dashboard of their own and the PIN's job is the return trip instead, so
   * leaving this here would be a second parent entrance nobody maintains.
   *
   * It stays for a legacy student — one with no family_uid — because for that
   * child's parent it is still the only window onto their work. Removing it
   * outright would take that away from every school not yet converted.
   */
  function applyParentAreaVisibility() {
    if (!childBelongsToFamily() && !isPaperLearner()) return;
    ['parentGateSidebarBtn', 'parentGateMobileBtn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }

  window.switchStudentSection = (section, shouldScroll = true) => {
    // Guarded here as well as by hiding the buttons: a stale onclick, a
    // bookmark or anything else that reaches the router directly must not walk
    // into a section this account is no longer meant to have.
    if (section === 'parent-gate' && (childBelongsToFamily() || isPaperLearner())) return;

    if (section === 'parent-gate' && !isParentUnlocked) {
      window.handleParentGateClick();
      return;
    }

    const validSections = ['overview', 'books', 'progress', 'rankings', 'club', 'parent-gate'];
    const nextSection = validSections.includes(section) ? section : 'overview';
    currentStudentSection = nextSection;

    document.querySelectorAll('.sidebar-nav li[data-section]').forEach((item) => {
      item.classList.toggle('active', item.dataset.section === nextSection);
    });

    document.querySelectorAll('.ds-stat[data-section]').forEach((item) => {
      item.classList.toggle('is-active', item.dataset.section === nextSection);
    });

    const parentSection = document.getElementById('studentParentSection');
    if (parentSection) {
      parentSection.classList.toggle('d-none', nextSection !== 'parent-gate');
    }

    // The club card is its own page, not a strip on the overview: showing it
    // only on demand keeps the daily habit list from competing with the
    // chapter work for the same scroll.
    const clubSection = document.getElementById('studentClubSection');
    if (clubSection) {
      clubSection.classList.toggle('d-none', nextSection !== 'club');
    }

    if (nextSection === 'parent-gate' && currentStudent) {
      const starsEl = document.getElementById('pgParentStarsValue');
      const compEl = document.getElementById('pgParentCompletedCount');
      if (starsEl) starsEl.textContent = String(gameState.points || 0);
      if (compEl) compEl.textContent = String((gameState.teacher_approved || []).length);
      loadParentReport();
    }

    if (nextSection === 'rankings') loadGlobalRankings();
    if (nextSection === 'club') loadClubSection();

    const target = getStudentSectionTarget(nextSection);
    if (shouldScroll && target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // This page called escapeHtml eleven times and never defined it — the
  // teacher and parent dashboards each carry their own copy, this one was
  // simply missing. Nothing had surfaced it because every call sits inside the
  // leaderboard and champions rendering, which was failing on permissions long
  // before it reached the first row. Same implementation as TeacherDashboard.
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  // The Parent Area's chapter list. It used to be a hardcoded "no chapters
  // pending" paragraph that no code ever touched, sitting under a counter that
  // said otherwise. Reads the student's own submissions — the rules already
  // allow that — and reports what the teacher did with each one.
  const PG_STATUS = {
    teacher_approved: { label: 'Approved', cls: 'completed', icon: 'fa-circle-check' },
    needs_redo:       { label: 'Needs redo', cls: 'rejected',  icon: 'fa-rotate-left' },
    pending_teacher:  { label: 'With the teacher', cls: 'pending', icon: 'fa-hourglass-half' }
  };

  function pgStatusOf(sub) {
    // Legacy sheets carry 'waiting_parent' from the old approval stage; there
    // is no parent step any more, so they are simply with the teacher.
    const raw = sub.reviewStatus === 'waiting_parent' ? 'pending_teacher' : sub.reviewStatus;
    return PG_STATUS[raw] || PG_STATUS.pending_teacher;
  }

  function pgFormatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function getLearnerSubmissions() {
    const studentUid = currentStudent.uid;
    const family = familyIdentity;
    const isFamily = !!family?.isFamilyAccount;
    const { collection, query, where, getDocs } = await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js');
    const snap = await getDocs(query(collection(db, 'activity_submissions'),
      isFamily ? where('family_uid', '==', family.familyUid) : where('student_uid', '==', studentUid)));
    return snap.docs.map((entry) => entry.data()).filter((entry) => entry.student_uid === studentUid);
  }

  async function showLearnerFeedback() {
    if (!currentStudent || currentStudent.role === 'individual') return;
    try {
      const rows = await getLearnerSubmissions();
      const recent = rows.filter((row) => String(row.teacherNotes || '').trim())
        .sort((a, b) => new Date(b.teacherReviewedAt || b.teacherApprovedAt || b.updatedAt || 0)
          - new Date(a.teacherReviewedAt || a.teacherApprovedAt || a.updatedAt || 0))[0];
      if (!recent) return;
      document.getElementById('learnerFeedbackNote').textContent = recent.teacherNotes.trim();
      const chapter = getAllChaptersInOrder().find((item) => item.stateId === recent.chapter_id);
      const link = document.getElementById('learnerFeedbackLesson');
      link.hidden = !chapter;
      if (chapter) link.href = 'activity.html?book=' + chapter.bId + '&chapter=' + chapter.cId;
      document.getElementById('learnerFeedback').hidden = false;
    } catch (error) {
      console.warn('Could not load teacher feedback', error);
    }
  }

  let parentReportLoaded = false;
  async function loadParentReport() {
    const listEl = document.getElementById('pgParentApprovalList');
    const pendEl = document.getElementById('pgParentPendingCount');
    if (!listEl || !currentStudent) return;
    if (parentReportLoaded) return;

    try {
      const rows = await getLearnerSubmissions();
      rows.sort((a, b) => new Date(b.updatedAt || b.submittedAt || 0) - new Date(a.updatedAt || a.submittedAt || 0));

      if (pendEl) {
        pendEl.textContent = String(rows.filter(r => pgStatusOf(r) === PG_STATUS.pending_teacher).length);
      }

      if (rows.length === 0) {
        listEl.innerHTML = '<p style="color:#6f7f96; font-size:0.85rem; font-style:italic;">Nothing submitted yet. Chapters will appear here once your child finishes one.</p>';
        parentReportLoaded = true;
        return;
      }

      listEl.innerHTML = rows.map(sub => {
        const st = pgStatusOf(sub);
        const when = pgFormatDate(sub.teacherApprovedAt || sub.teacherReviewedAt || sub.submittedAt);
        const note = String(sub.teacherNotes || '').trim();
        return '<div class="pg-report-row">' +
            '<div class="pg-report-head">' +
              '<strong>' + escapeHtml(sub.chapter_title || sub.chapter_id || 'Chapter') + '</strong>' +
              '<span class="status-pill ' + st.cls + '"><i class="fas ' + st.icon + '"></i> ' + st.label + '</span>' +
            '</div>' +
            (when ? '<div class="pg-report-date">' + escapeHtml(when) + '</div>' : '') +
            (note
              ? '<div class="pg-report-note"><i class="fas fa-comment-dots"></i> ' + escapeHtml(note) + '</div>'
              : '<div class="pg-report-note muted">No note from the teacher.</div>') +
          '</div>';
      }).join('');
      parentReportLoaded = true;
    } catch (e) {
      console.error('Parent report error:', e);
      listEl.innerHTML = '<p style="color:#dc2626; font-size:0.85rem;">Could not load the chapter list. Please refresh.</p>';
    }
  }

  function bindStudentSectionControls() {
    document.querySelectorAll('.sidebar-nav li[data-section], .ds-stat[data-section]').forEach((control) => {
      if (control.dataset.sectionBound === 'true') return;

      control.dataset.sectionBound = 'true';
      control.addEventListener('click', () => window.switchStudentSection(control.dataset.section));
      control.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          window.switchStudentSection(control.dataset.section);
        }
      });
    });
  }

  // Define global ranking function
  let leaderboardLoaded = false;
  // Shared cache so Champions + Leaderboard don't duplicate Firebase queries
  let _rankingCache = null;
  // Reads /public_scores, not /users. A student is not allowed to list other
  // people's user docs — those carry phone, email and invitation_code — so the
  // old two-query-on-users version always failed with permission-denied. The
  // mirrorPublicScore Cloud Function keeps this collection in sync with the
  // handful of fields the board renders.
  async function fetchRankingData() {
    if (_rankingCache) return _rankingCache;
    const { collection, query, orderBy, limit, getDocs } = await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js');
    const scoresRef = collection(db, 'public_scores');
    const snap = await getDocs(query(scoresRef, orderBy('points', 'desc'), limit(30)));
    const all = [];
    snap.forEach(d => {
      const s = d.data();
      // Keep the shape the board callers already expect.
      all.push({
        id: d.id,
        name: s.name,
        photoURL: s.photoURL,
        role: s.role,
        school_name: s.school_name,
        game_state: { points: s.points || 0 }
      });
    });
    _rankingCache = all;
    return _rankingCache;
  }

  async function loadChampionsBoard() {
    const board = document.getElementById('championsBoard');
    const podium = document.getElementById('championsPodium');
    if (!board || !podium) return;
    try {
      const all = (await fetchRankingData()).slice(0, 3);
      if (all.length === 0) { board.style.display = 'none'; return; }
      const crowns = ['👑', '', ''];
      let html = '';
      all.forEach((u, i) => {
        const rank = i + 1;
        const pts = u.game_state && u.game_state.points ? u.game_state.points : 0;
        const avatar = u.photoURL || buildAvatarUrl(u.name);
        const name = u.name || 'Learner';
        const isMe = currentStudent && u.id === currentStudent.uid;
        html += '<div class="podium-slot rank-' + rank + '">' +
          '<div class="podium-avatar-wrap">' +
            (rank === 1 ? '<span class="podium-crown">' + crowns[0] + '</span>' : '') +
            '<img class="podium-avatar" src="' + escapeHtml(avatar) + '" alt="">' +
            '<span class="podium-badge">' + rank + '</span>' +
          '</div>' +
          '<div class="podium-name">' + escapeHtml(name) + (isMe ? ' (You)' : '') + '</div>' +
          '<div class="podium-xp">' + pts + ' XP</div>' +
          '<div class="podium-bar"></div>' +
        '</div>';
      });
      podium.innerHTML = html;
      board.style.display = 'block';
    } catch(e) {
      console.error('Champions board error:', e);
      board.style.display = 'none';
    }
  }

  // ── Club: the day's micro-habits ────────────────────────────────────────
  //
  // A tick writes a 'pending' habit_log and nothing else. Value Credits are
  // added by the reviewHabitLogs callable after a mentor approves, which is
  // why nothing here ever touches club_points — the Firestore rules would
  // refuse it anyway, and a client that could award its own credits would
  // make the whole house standing meaningless.
  //
  // Today's logs are keyed by document id (student_date_habit), so this reads
  // three documents by id rather than running a query. That also means a
  // double tap rewrites the same document instead of banking twice.
  let clubTodayLogs = {};

  function clubStudentHouse() {
    const house = currentStudent && currentStudent.house ? String(currentStudent.house) : '';
    return CLUB_HOUSE_IDS.includes(house) ? house : '';
  }


  // ── The house quiz ──────────────────────────────────────────────────────
  //
  // A school allocates its students. A self-study member has nobody to do
  // that, so they answer six situations and the server works out which house
  // they lean toward. Nothing here knows which answer means which house — the
  // questions arrive stripped and assignHouseFromQuiz does the arithmetic.

  /** question id -> chosen option id. */
  let hqAnswers = {};
  /** Opened once per visit. A member who dismissed it is not nagged again. */
  let clubQuizOffered = false;

  /**
   * Should this account be offered the quiz?
   *
   * Checked on every club load rather than only at signup, so members who
   * registered before the quiz existed are picked up the next time they open
   * the club. A school student is never offered it: their house is their
   * school's decision and the callable would refuse them anyway.
   */
  function hqShouldOffer() {
    return !!currentStudent
      && currentStudent.role === 'individual'
      && !clubStudentHouse();
  }

  /**
   * Does this member verify their own work?
   *
   * True only for a self-study account, which reviewHabitLogs and
   * reviewCreditEntries both allow to rule on their own entries because there
   * is no mentor to wait for. A school student is never in this position — for
   * them the whole point is that somebody else reads it.
   */
  function isSelfVerifier() {
    return !!currentStudent && currentStudent.role === 'individual';
  }

  function hqRender() {
    const el = document.getElementById('hqQuestions');
    if (!el) return;

    el.innerHTML = HOUSE_QUIZ.map((q, i) => {
      return '<div class="hq-q">' +
        '<span class="hq-q-n">Question ' + (i + 1) + ' of ' + HOUSE_QUIZ.length + '</span>' +
        '<span class="hq-prompt">' + escapeHtml(q.prompt) +
          '<span class="hq-prompt-ur">' + escapeHtml(q.promptUr) + '</span>' +
        '</span>' +
        '<div class="hq-options">' +
          q.options.map((o) =>
            '<button type="button" class="hq-opt" id="hqOpt_' + q.id + '_' + o.id + '"' +
              ' onclick="window.pickHouseQuiz(\\'' + q.id + '\\', \\'' + o.id + '\\')">' +
              '<span class="hq-tick"><i class="fas fa-check"></i></span>' +
              '<span class="hq-opt-text">' +
                '<span class="hq-opt-en">' + escapeHtml(o.text) + '</span>' +
                '<span class="hq-opt-ur">' + escapeHtml(o.textUr) + '</span>' +
              '</span>' +
            '</button>'
          ).join('') +
        '</div>' +
      '</div>';
    }).join('');

    hqRefreshProgress();
  }

  function hqRefreshProgress() {
    const done = Object.keys(hqAnswers).length;
    const total = HOUSE_QUIZ.length;
    const bar = document.getElementById('hqProgressBar');
    const count = document.getElementById('hqCount');
    const submit = document.getElementById('hqSubmit');

    if (bar) bar.style.width = Math.round((done / total) * 100) + '%';
    if (count) {
      count.textContent = done === total ? 'All answered' : done + ' of ' + total + ' answered';
      count.classList.toggle('is-ok', done === total);
    }
    if (submit) submit.disabled = done !== total;
  }

  window.pickHouseQuiz = (questionId, optionId) => {
    const question = HOUSE_QUIZ.find((q) => q.id === questionId);
    if (!question) return;

    // One answer per question: clear the siblings before marking this one.
    question.options.forEach((o) => {
      const el = document.getElementById('hqOpt_' + questionId + '_' + o.id);
      if (el) el.classList.toggle('is-picked', o.id === optionId);
    });

    hqAnswers[questionId] = optionId;
    hqRefreshProgress();
  };

  window.openHouseQuiz = () => {
    const modal = document.getElementById('houseQuizModal');
    if (!modal) return;
    hqAnswers = {};
    document.getElementById('hqQuizView').classList.remove('d-none');
    document.getElementById('hqResultView').classList.add('d-none');
    hqRender();
    modal.classList.add('active');
  };

  window.closeHouseQuiz = () => {
    const modal = document.getElementById('houseQuizModal');
    if (modal) modal.classList.remove('active');
  };

  window.submitHouseQuiz = async () => {
    const submit = document.getElementById('hqSubmit');
    if (Object.keys(hqAnswers).length !== HOUSE_QUIZ.length) return;
    if (submit) { submit.disabled = true; submit.textContent = 'Working it out…'; }

    try {
      const res = await callAssignHouseFromQuiz({ answers: hqAnswers });
      const out = (res && res.data) || {};
      const house = clubHouse(out.house);
      if (!house) throw new Error('The club did not recognise that house.');

      // Keep the local copy in step so the club can render immediately without
      // a round trip back to Firestore.
      currentStudent.house = out.house;

      const crest = document.getElementById('hqCrest');
      if (crest) {
        crest.textContent = house.icon;
        crest.style.background = house.color;
        crest.style.color = house.ink;
      }
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set('hqHouseName', house.name);
      set('hqMotto', house.motto);
      set('hqShadowName', house.shadow);
      set('hqShadowDesc', house.shadowDesc);

      document.getElementById('hqQuizView').classList.add('d-none');
      document.getElementById('hqResultView').classList.remove('d-none');
    } catch (e) {
      console.error('[Club] Could not join a house:', e);
      alert('Could not work out your house: ' + (e && e.message ? e.message : 'please try again.'));
      if (submit) { submit.disabled = false; submit.textContent = 'Join my house'; }
    }
  };

  window.finishHouseQuiz = async () => {
    window.closeHouseQuiz();
    // Rebuild the club from scratch — the member now has a house, habits and
    // a place in the Global Virtual House standings.
    await loadClubSection();
  };

  async function loadClubSection() {
    const noHouse = document.getElementById('clubNoHouse');
    const body = document.getElementById('clubBody');
    if (!noHouse || !body || !currentStudent) return;

    const houseId = clubStudentHouse();
    if (!houseId) {
      noHouse.classList.remove('d-none');
      body.classList.add('d-none');

      // A self-study member is not waiting for anyone — they can sort
      // themselves in right now, so say that instead of naming a teacher.
      const offer = hqShouldOffer();
      const text = document.getElementById('clubNoHouseText');
      const btn = document.getElementById('clubTakeQuizBtn');
      if (text && offer) {
        text.textContent = 'Answer six short questions and the club will work out which of the four houses fits you — Sidq, Amanah, Rahmah or Adl. It takes a minute, and you only do it once.';
      }
      if (btn) btn.classList.toggle('d-none', !offer);

      // Opened for them rather than waiting to be found. Without a house there
      // is no club at all, so an unprompted member simply sees an empty panel.
      if (offer && !clubQuizOffered) {
        clubQuizOffered = true;
        window.openHouseQuiz();
      }
      return;
    }

    const house = clubHouse(houseId);
    noHouse.classList.add('d-none');
    body.classList.remove('d-none');

    // Banner
    const crest = document.getElementById('clubCrest');
    if (crest) {
      crest.textContent = house.icon;
      crest.style.background = house.color;
      crest.style.color = house.ink;
    }
    document.getElementById('clubHouseName').textContent = house.name;
    document.getElementById('clubHouseMotto').textContent = house.sub + ' — ' + house.motto;
    document.getElementById('clubShadowName').textContent = house.shadow;
    document.getElementById('clubShadowDesc').textContent = house.shadowDesc;

    const vc = typeof currentStudent.club_points === 'number' ? currentStudent.club_points : 0;
    const tier = clubTier(vc);
    document.getElementById('clubVcValue').textContent = String(vc);
    const chip = document.getElementById('clubTierChip');
    if (chip) chip.textContent = tier.icon + ' ' + tier.label;

    const dateKey = clubToday();
    const label = document.getElementById('clubTodayLabel');
    if (label) {
      label.textContent = '· ' + new Date().toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long'
      });
    }

    await refreshClubHabits(houseId, dateKey);
    await refreshClubStandings(houseId);
    // Module 3 last: it is the slowest of the three and the least urgent, and
    // it must not hold up the habits a student came here to tick.
    await refreshValueEconomy(houseId);
  }

  /**
   * The four house totals, read by document id rather than queried.
   *
   * house_scores ids are scope__house (see clubHouseScoreId), so the four
   * documents this student cares about are known up front — no index, no
   * ordering, and no chance of reading another school's houses by accident.
   * A house nobody has earned in yet has no document at all, which is a
   * genuine zero rather than an error.
   */
  async function refreshClubStandings(myHouseId) {
    const el = document.getElementById('clubStandings');
    if (!el || !currentStudent) return;

    const scope = currentStudent.school_id || '';
    try {
      const snaps = await Promise.all(CLUB_HOUSE_IDS.map((id) =>
        getDoc(doc(db, 'house_scores', clubHouseScoreId(scope, id)))
      ));

      const rows = CLUB_HOUSE_IDS.map((id, i) => {
        const data = snaps[i].exists() ? snaps[i].data() : null;
        const points = data && typeof data.points === 'number' ? data.points : 0;
        return { id: id, points: points };
      });

      // Points first; ties fall back to the fixed house order so two level
      // houses do not swap places every time the page is opened.
      rows.sort((a, b) =>
        b.points - a.points || CLUB_HOUSE_IDS.indexOf(a.id) - CLUB_HOUSE_IDS.indexOf(b.id)
      );

      el.innerHTML = rows.map((row, i) => {
        const house = clubHouse(row.id);
        if (!house) return '';
        const mine = row.id === myHouseId;
        return '<div class="club-stand-row' + (mine ? ' is-mine' : '') + '">' +
          '<span class="club-stand-rank">' + (i + 1) + '</span>' +
          '<span class="club-stand-dot" style="background:' + house.color + ';"></span>' +
          '<span class="club-stand-name">' + escapeHtml(house.name) + '</span>' +
          (mine ? '<span class="club-stand-you">Your house</span>' : '') +
          '<span class="club-stand-pts">' + row.points + '<span>VC</span></span>' +
        '</div>';
      }).join('');

      const hint = document.getElementById('clubStandHint');
      if (hint && !currentStudent.school_id) {
        // No school means the Global Virtual House: these totals are shared
        // with every other self-study member, not with classmates.
        hint.textContent = 'You are in the Global Virtual House — these totals are shared with self-study members everywhere.';
      }
    } catch (e) {
      console.warn('[Club] Standings unavailable:', e && e.message);
      el.innerHTML = '<p style="color:#94a3b8; text-align:center; padding:1rem; font-size:0.85rem;">Standings are unavailable right now.</p>';
    }
  }

  /**
   * Is the signed-in account the parent rather than the learner?
   *
   * Decides which field a habit_logs query has to filter on. A child who signs
   * in to their own account is NOT this case even though their logs carry a
   * family_uid — they are the caller, so student_uid is what the rules match.
   */
  function isClubFamilyCaller() {
    return !!(familyIdentity && familyIdentity.isFamilyAccount && familyIdentity.familyUid);
  }

  async function refreshClubHabits(houseId, dateKey) {
    const house = clubHouse(houseId);
    const listEl = document.getElementById('clubHabitList');
    if (!house || !listEl) return;

    const studentUid = currentStudent.uid;
    clubTodayLogs = {};

    try {
      // Asked as a query rather than three getDoc calls on clubLogId(). A log
      // exists only once the habit has been ticked, and a get on a document
      // that is not there evaluates 'resource.data.student_uid' against null,
      // which the rules raise as an error rather than returning an empty
      // snapshot. Fetching by id therefore failed for every student who had
      // not already ticked all three habits — which is every student at the
      // start of every day. A list is only ever evaluated against documents
      // that do exist.
      //
      // Filtered exactly the way the chapter list above is, and for the same
      // reason: on a family login student_uid is not the caller, the rules
      // match on family_uid instead, and a list is permitted only when the
      // query itself proves the clause the rules will use. Siblings come back
      // too and are dropped below.
      const todaySnap = await getDocs(query(
        collection(db, 'habit_logs'),
        isClubFamilyCaller()
          ? where('family_uid', '==', familyIdentity.familyUid)
          : where('student_uid', '==', studentUid),
        where('log_date', '==', dateKey)
      ));
      todaySnap.forEach((snap) => {
        const log = snap.data();
        if (log.student_uid === studentUid) clubTodayLogs[log.habit_id] = log;
      });
    } catch (e) {
      console.error('[Club] Could not read today\\'s habits:', e);
      listEl.innerHTML = '<p style="color:#b91c1c; text-align:center; padding:1.5rem;">Could not load your habits. Please try again.</p>';
      return;
    }

    listEl.innerHTML = house.habits.map((habit) => {
      const log = clubTodayLogs[habit.id];
      const status = log ? log.status : '';
      const cls = status === 'approved' ? 'is-approved'
        : status === 'rejected' ? 'is-rejected'
        : status === 'pending' ? 'is-pending' : '';
      // A self-study member rules on their own work — the weakest check the
      // platform allows, so it is named rather than hidden. "Waiting for
      // mentor" is also wrong for them: nobody else is coming.
      const selfRuled = log && log.self_verified === true;
      const tag = status === 'approved' ? '+' + habit.vc + ' VC earned' + (selfRuled ? ' · self-checked' : '')
        : status === 'rejected' ? 'Sent back'
        : status === 'pending' ? (isSelfVerifier() ? 'Waiting for you to confirm' : 'Waiting for mentor')
        : '+' + habit.vc + ' VC';
      const mark = status === 'rejected'
        ? '<i class="fas fa-xmark"></i>'
        : status ? '<i class="fas fa-check"></i>' : '';
      // Approved work is final; a rejected habit stays ticked so the student
      // reads the note rather than silently re-ticking past it.
      const locked = status === 'approved' || status === 'rejected';
      const note = status === 'rejected' && log.mentor_note
        ? '<div class="club-habit-note">' + escapeHtml(log.mentor_note) + '</div>'
        : '';

      const button = '<button type="button" class="club-habit ' + cls + '"' +
        (locked ? ' disabled' : '') +
        ' onclick="window.openClubHabit(\\'' + habit.id + '\\')">' +
        '<span class="club-habit-box">' + mark + '</span>' +
        '<span class="club-habit-info">' +
          '<span class="club-habit-name">' + escapeHtml(habit.name) + '</span>' +
          '<span class="club-habit-desc">' + escapeHtml(habit.desc) + '</span>' +
          note +
        '</span>' +
        '<span class="club-habit-tag">' + tag + '</span>' +
      '</button>';

      // A mentor has ruled: there is nothing left to write, so no composer.
      if (locked) return '<div class="club-habit-item">' + button + '</div>';

      const written = log && log.reflection_text ? log.reflection_text : '';
      return '<div class="club-habit-item" id="clubItem_' + habit.id + '">' +
        button +
        '<div class="club-habit-composer d-none" id="clubComposer_' + habit.id + '">' +
          '<textarea id="clubText_' + habit.id + '"' +
            ' placeholder="What did you actually do? Write it in a sentence or two."' +
            ' oninput="window.clubComposerInput(\\'' + habit.id + '\\')">' +
            escapeHtml(written) +
          '</textarea>' +
          '<div class="club-composer-foot">' +
            '<span class="club-composer-count" id="clubCount_' + habit.id + '"></span>' +
            (log ? '<button type="button" class="club-composer-btn ghost" onclick="window.removeClubHabit(\\'' + habit.id + '\\')">Remove tick</button>' : '') +
            '<button type="button" class="club-composer-btn ghost" onclick="window.closeClubHabit(\\'' + habit.id + '\\')">Cancel</button>' +
            '<button type="button" class="club-composer-btn save" id="clubSave_' + habit.id + '"' +
              ' onclick="window.saveClubHabit(\\'' + habit.id + '\\')">' +
              (log ? 'Save' : 'Tick it') +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    const pending = Object.values(clubTodayLogs).filter((l) => l.status === 'pending').length;
    const pendingEl = document.getElementById('clubPendingValue');
    if (pendingEl) pendingEl.textContent = String(pending);

    // Lifetime approvals, not just today's — the count is a record of what the
    // student has actually built, which is the point of a compounding habit.
    try {
      // Same ownership filter as today's list, for the same rules reason — on
      // a family login a student_uid query proves nothing the rules can use,
      // and this tile sat at zero for every family account.
      const approvedSnap = await getDocs(query(
        collection(db, 'habit_logs'),
        isClubFamilyCaller()
          ? where('family_uid', '==', familyIdentity.familyUid)
          : where('student_uid', '==', currentStudent.uid),
        where('status', '==', 'approved')
      ));
      let approved = 0;
      approvedSnap.forEach((snap) => {
        if (snap.data().student_uid === currentStudent.uid) approved++;
      });
      const approvedEl = document.getElementById('clubApprovedValue');
      if (approvedEl) approvedEl.textContent = String(approved);
    } catch (e) {
      console.warn('[Club] Approved count unavailable:', e && e.message);
    }
  }

  // ── Club: writing the reflection ────────────────────────────────────────
  //
  // Ticking used to be a single click. It now opens a box and the log is not
  // written until CLUB_REFLECTION_MIN characters have been typed, because a
  // tick with nothing behind it is a button press, not an act. The same floor
  // is enforced in firestore.rules, so skipping this UI gains nothing.

  window.openClubHabit = (habitId) => {
    const item = document.getElementById('clubItem_' + habitId);
    const composer = document.getElementById('clubComposer_' + habitId);
    if (!item || !composer) return;

    const opening = composer.classList.contains('d-none');
    composer.classList.toggle('d-none', !opening);
    item.classList.toggle('is-open', opening);
    if (opening) {
      window.clubComposerInput(habitId);
      const box = document.getElementById('clubText_' + habitId);
      if (box) box.focus();
    }
  };

  window.closeClubHabit = (habitId) => {
    const item = document.getElementById('clubItem_' + habitId);
    const composer = document.getElementById('clubComposer_' + habitId);
    if (composer) composer.classList.add('d-none');
    if (item) item.classList.remove('is-open');
  };

  /** Live count, and the save button stays dead until the floor is cleared. */
  window.clubComposerInput = (habitId) => {
    const box = document.getElementById('clubText_' + habitId);
    const count = document.getElementById('clubCount_' + habitId);
    const save = document.getElementById('clubSave_' + habitId);
    if (!box) return;

    const written = box.value.trim().length;
    const ok = written >= CLUB_REFLECTION_MIN;
    if (count) {
      count.textContent = ok
        ? 'Ready to send'
        : written + ' / ' + CLUB_REFLECTION_MIN + ' characters';
      count.classList.toggle('is-ok', ok);
    }
    if (save) save.disabled = !ok;
  };

  window.saveClubHabit = async (habitId) => {
    const houseId = clubStudentHouse();
    if (!houseId || !currentStudent) return;
    const habit = clubHabit(houseId, habitId);
    if (!habit) return;

    const box = document.getElementById('clubText_' + habitId);
    if (!box) return;
    const text = box.value.trim();
    if (text.length < CLUB_REFLECTION_MIN) return;

    const dateKey = clubToday();
    const logId = clubLogId(currentStudent.uid, dateKey, habitId);
    const existing = clubTodayLogs[habitId];

    // A mentor has already ruled: the log is a record now, not a draft.
    if (existing && existing.status !== 'pending') return;

    try {
      if (existing) {
        // Rewriting a reflection that is still waiting. The rules allow only
        // these keys to move, which is why nothing else is sent.
        await updateDoc(doc(db, 'habit_logs', logId), {
          reflection_text: text,
          reflection_key: clubReflectionKey(text),
          updated_at: new Date().toISOString()
        });
      } else {
        const log = Object.assign({
          house: houseId,
          habit_id: habit.id,
          habit_name: habit.name,
          log_date: dateKey,
          status: 'pending',
          reflection_text: text,
          reflection_key: clubReflectionKey(text),
          created_at: new Date().toISOString()
        }, acOwnership(familyIdentity));
        // school_id is denormalized the way every other collection does it, so
        // the teacher's queue can filter on it without a second read. A
        // self-study account has none and simply omits the field.
        if (currentStudent.school_id) log.school_id = currentStudent.school_id;
        await setDoc(doc(db, 'habit_logs', logId), log);
      }
      await refreshClubHabits(houseId, dateKey);
    } catch (e) {
      console.error('[Club] Could not save habit:', e);
      alert('Could not save that habit. Please check your connection and try again.');
    }
  };

  /** Un-ticking a mistake. Allowed right up until a mentor rules on it. */
  window.removeClubHabit = async (habitId) => {
    const houseId = clubStudentHouse();
    if (!houseId || !currentStudent) return;
    const existing = clubTodayLogs[habitId];
    if (!existing || existing.status !== 'pending') return;

    const dateKey = clubToday();
    try {
      await deleteDoc(doc(db, 'habit_logs', clubLogId(currentStudent.uid, dateKey, habitId)));
      await refreshClubHabits(houseId, dateKey);
    } catch (e) {
      console.error('[Club] Could not remove habit:', e);
      alert('Could not remove that tick. Please try again.');
    }
  };


  // ── Value Economy (module 3) ────────────────────────────────────────────
  //
  // Daily habits pay a flat ten credits and the student ticks them. These are
  // the larger acts: the student writes what they did, and the Values Council
  // decides what it was worth. Nothing here ever writes status or
  // points_awarded — the rules refuse it, and reviewCreditEntries is the only
  // door credits come through.

  /** Live prices, keyed by category id. Empty until loaded. */
  let veLivePrices = {};
  /** This student's own entries, newest first. */
  let veMyEntries = [];

  /**
   * The price list a school is actually running.
   *
   * The seed in valueEconomy.ts is only a default — an admin may have changed
   * a price, and showing the student the old number would mean promising them
   * credits the callable will not pay. A category with no document keeps its
   * seed price, which is the same fallback the callable applies.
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
      // Prices are readable by anyone signed in, so this should not happen —
      // but a failure here must not take the panel down. The seed stands.
      console.warn('[Values] Live prices unavailable, using defaults:', e && e.message);
    }
  }

  async function veLoadMyEntries() {
    veMyEntries = [];
    try {
      const snap = await getDocs(query(
        collection(db, 'credit_entries'),
        isClubFamilyCaller()
          ? where('family_uid', '==', familyIdentity.familyUid)
          : where('student_uid', '==', currentStudent.uid)
      ));
      snap.forEach((d) => {
        const entry = d.data();
        if (entry.student_uid === currentStudent.uid) veMyEntries.push({ id: d.id, ...entry });
      });
      veMyEntries.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    } catch (e) {
      console.warn('[Values] Could not read your entries:', e && e.message);
    }
  }

  function veRenderCategories() {
    const el = document.getElementById('veCategoryList');
    if (!el) return;

    // A category the school has switched off is not offered — a student should
    // not be able to spend an evening on something that cannot be awarded.
    const live = VALUE_CATEGORIES.filter((c) => typeof veLivePrices[c.id] === 'number');
    if (!live.length) {
      el.innerHTML = '<p style="color:#94a3b8; text-align:center; padding:1rem; font-size:0.85rem;">No value categories are open right now.</p>';
      return;
    }

    el.innerHTML = live.map((c) => {
      const house = clubHouse(c.house);
      const dot = house ? house.color : '#94a3b8';
      return '<div class="ve-item" id="veItem_' + c.id + '">' +
        '<button type="button" class="ve-row" id="veRow_' + c.id + '"' +
          ' onclick="window.veOpen(\\'' + c.id + '\\')">' +
          '<span class="ve-dot" style="background:' + dot + ';"></span>' +
          '<span class="ve-names">' +
            '<span class="ve-name">' + escapeHtml(c.name) + '</span>' +
            '<span class="ve-name-ur">' + escapeHtml(c.nameUr) + '</span>' +
          '</span>' +
          '<span class="ve-pts">' + veLivePrices[c.id] + ' VC</span>' +
        '</button>' +
        '<div class="ve-composer d-none" id="veComposer_' + c.id + '">' +
          '<textarea id="veText_' + c.id + '"' +
            ' placeholder="' + escapeHtml(c.example) + ' — write what you actually did."' +
            ' oninput="window.veInput(\\'' + c.id + '\\')"></textarea>' +
          '<div class="ve-composer-foot">' +
            '<span class="ve-count" id="veCount_' + c.id + '"></span>' +
            '<button type="button" class="ve-btn ghost" onclick="window.veClose(\\'' + c.id + '\\')">Cancel</button>' +
            '<button type="button" class="ve-btn save" id="veSave_' + c.id + '"' +
              ' onclick="window.veSubmit(\\'' + c.id + '\\')">Send to the Council</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function veRenderMine() {
    const el = document.getElementById('veMine');
    if (!el) return;
    if (!veMyEntries.length) { el.innerHTML = ''; return; }

    // Only the recent ones: this is a status list, not an archive.
    el.innerHTML = veMyEntries.slice(0, 6).map((entry) => {
      const cat = valueCategory(entry.category_id);
      const name = cat ? cat.name : entry.category_id;
      const cls = entry.status === 'approved' ? 'is-approved'
        : entry.status === 'rejected' ? 'is-rejected' : '';
      const tag = entry.status === 'approved'
          ? '+' + (entry.points_awarded || 0) + ' VC' + (entry.self_verified === true ? ' · self-checked' : '')
        : entry.status === 'rejected' ? 'Sent back'
        : (isSelfVerifier() ? 'Waiting for you to confirm' : 'With the Council');
      const note = entry.status === 'rejected' && entry.council_note
        ? '<div class="ve-mine-note">' + escapeHtml(entry.council_note) + '</div>'
        : '';
      const withdraw = entry.status === 'pending'
        ? '<button type="button" class="ve-btn ghost" onclick="window.veWithdraw(\\'' + entry.id + '\\')">Withdraw</button>'
        : '';
      return '<div class="ve-mine-row ' + cls + '">' +
        '<span class="ve-mine-name">' + escapeHtml(name) + note + '</span>' +
        withdraw +
        '<span class="ve-mine-tag">' + tag + '</span>' +
      '</div>';
    }).join('');
  }

  /**
   * What the house was fined for.
   *
   * Read by house rather than by student: a complaint is filed against the
   * whole house, and every member is entitled to the reason. A house told only
   * that it lost fifty points has been punished without being told what for.
   */
  async function veRenderComplaints(houseId) {
    const el = document.getElementById('veComplaints');
    if (!el || !houseId) return;

    try {
      const snap = await getDocs(query(
        collection(db, 'council_complaints'),
        where('school_id', '==', currentStudent.school_id || ''),
        where('house', '==', houseId)
      ));
      const rows = [];
      snap.forEach((d) => rows.push(d.data()));
      rows.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

      if (!rows.length) { el.classList.add('d-none'); el.innerHTML = ''; return; }

      el.classList.remove('d-none');
      el.innerHTML = '<h4 class="club-subhead"><i class="fas fa-scale-balanced"></i> Council rulings on your house</h4>' +
        '<p class="club-hint">When one member of a house breaks the code, the house answers for it together. No member\\'s own credits are touched.</p>' +
        rows.slice(0, 5).map((row) => {
          const when = String(row.created_at || '').slice(0, 10);
          return '<div class="ve-complaint">' +
            '<div class="ve-complaint-head">' +
              '<span>' + escapeHtml(when) + '</span>' +
              '<span class="ve-complaint-cost">&minus;' + (row.points_deducted || 0) + ' VC from the house</span>' +
            '</div>' +
            '<p>' + escapeHtml(row.reason || '') + '</p>' +
          '</div>';
        }).join('');
    } catch (e) {
      console.warn('[Values] Complaints unavailable:', e && e.message);
      el.classList.add('d-none');
    }
  }

  async function refreshValueEconomy(houseId) {
    await veLoadPrices();
    veRenderCategories();
    await veLoadMyEntries();
    veRenderMine();
    await veRenderComplaints(houseId);
  }

  window.veOpen = (categoryId) => {
    const row = document.getElementById('veRow_' + categoryId);
    const composer = document.getElementById('veComposer_' + categoryId);
    if (!row || !composer) return;
    const opening = composer.classList.contains('d-none');
    composer.classList.toggle('d-none', !opening);
    row.classList.toggle('is-open', opening);
    if (opening) {
      window.veInput(categoryId);
      const box = document.getElementById('veText_' + categoryId);
      if (box) box.focus();
    }
  };

  window.veClose = (categoryId) => {
    const row = document.getElementById('veRow_' + categoryId);
    const composer = document.getElementById('veComposer_' + categoryId);
    if (composer) composer.classList.add('d-none');
    if (row) row.classList.remove('is-open');
  };

  /** Live count, and the send button stays dead until the floor is cleared. */
  window.veInput = (categoryId) => {
    const box = document.getElementById('veText_' + categoryId);
    const count = document.getElementById('veCount_' + categoryId);
    const save = document.getElementById('veSave_' + categoryId);
    if (!box) return;
    const written = box.value.trim().length;
    const ok = written >= VALUE_ENTRY_MIN;
    if (count) {
      count.textContent = ok ? 'Ready to send' : written + ' / ' + VALUE_ENTRY_MIN + ' characters';
      count.classList.toggle('is-ok', ok);
    }
    if (save) save.disabled = !ok;
  };

  window.veSubmit = async (categoryId) => {
    const houseId = clubStudentHouse();
    if (!houseId || !currentStudent) return;
    const box = document.getElementById('veText_' + categoryId);
    if (!box) return;
    const text = box.value.trim();
    if (text.length < VALUE_ENTRY_MIN) return;

    const save = document.getElementById('veSave_' + categoryId);
    if (save) save.disabled = true;

    // Generated id, not a deterministic one: unlike a habit, a student may
    // earn the same category many times in a term and a fixed id would
    // silently overwrite the last award.
    const entry = Object.assign({
      house: houseId,
      category_id: categoryId,
      description: text,
      status: 'pending',
      created_at: new Date().toISOString()
    }, acOwnership(familyIdentity));
    if (currentStudent.school_id) entry.school_id = currentStudent.school_id;

    try {
      await addDoc(collection(db, 'credit_entries'), entry);
      box.value = '';
      window.veClose(categoryId);
      await veLoadMyEntries();
      veRenderMine();
    } catch (e) {
      console.error('[Values] Could not send that entry:', e);
      alert('Could not send that to the Council. Please check your connection and try again.');
      if (save) save.disabled = false;
    }
  };

  /** Withdrawing is allowed right up until the Council has ruled. */
  window.veWithdraw = async (entryId) => {
    try {
      await deleteDoc(doc(db, 'credit_entries', entryId));
      await veLoadMyEntries();
      veRenderMine();
    } catch (e) {
      console.error('[Values] Could not withdraw that entry:', e);
      alert('Could not withdraw that entry. Please try again.');
    }
  };

  async function loadGlobalRankings() {
    if (leaderboardLoaded) return;
    const listEl = document.getElementById('globalLeaderboardList');
    if (!listEl) return;
    try {
      const combined = await fetchRankingData();

      let lbHtml = '';
      let myRankHTML = '';
      let meInTop30 = false;

      combined.forEach((user, idx) => {
        const rank = idx + 1;
        let rankClass = '';
        let rankIcon = rank;
        if (rank === 1) { rankClass = 'gold'; rankIcon = '<i class="fas fa-crown"></i>'; }
        else if (rank === 2) { rankClass = 'silver'; rankIcon = '<i class="fas fa-medal"></i>'; }
        else if (rank === 3) { rankClass = 'bronze'; rankIcon = '<i class="fas fa-award"></i>'; }

        const isMe = user.id === currentStudent?.uid;
        if (isMe) meInTop30 = true;
        
        const avatar = user.photoURL || buildAvatarUrl(user.name);
        // Show full name
        const displayName = user.name || 'Anonymous Learner';
        const schoolName = user.role === 'individual' ? 'Independent Learner' : (user.school_name || 'School Learner');
        const userPoints = user.game_state && user.game_state.points ? user.game_state.points : 0;

        lbHtml += \`
          <div class="lb-item \${isMe ? 'is-me' : ''}">
            <div class="lb-rank \${rankClass}">\${rankIcon}</div>
            <img class="lb-avatar" src="\${escapeHtml(avatar)}" alt="Avatar">
            <div class="lb-info">
              <p class="lb-name">\${escapeHtml(displayName)}\${isMe ? ' (You)' : ''}</p>
              <p class="lb-school">\${escapeHtml(schoolName)}</p>
            </div>
            <div class="lb-points">\${userPoints} XP</div>
          </div>
        \`;
      });
      
      if (!meInTop30 && currentStudent) {
        myRankHTML = \`
          <div style="border-top: 2px dashed #e2e8f0; margin-top: 1rem; padding-top: 1rem;">
            <div class="lb-item is-me">
              <div class="lb-rank" style="font-size:0.9rem;">--</div>
              <img class="lb-avatar" src="\${escapeHtml(getCurrentPhotoUrl())}" alt="Avatar">
              <div class="lb-info">
                <p class="lb-name">\${escapeHtml(currentStudent.name || 'You')} (You)</p>
                <p class="lb-school">\${escapeHtml(currentStudent.role === 'individual' ? 'Independent Learner' : (currentStudent.school_name || 'School Learner'))}</p>
              </div>
              <div class="lb-points">\${gameState.points || 0} XP</div>
            </div>
          </div>
        \`;
      }

      if (combined.length === 0) {
        lbHtml = '<div style="text-align:center; color:#64748b; padding:2rem;">No rankings available yet.</div>';
      }

      listEl.innerHTML = lbHtml + myRankHTML;
      leaderboardLoaded = true;
    } catch (e) {
      console.error('Error loading leaderboard:', e);
      listEl.innerHTML = '<div style="text-align:center; color:#ef4444; padding:2rem;">Failed to load rankings.</div>';
    }
  }

  bindStudentSectionControls();

  function makeInteractiveCard(element, handler) {
    element.setAttribute('role', 'button');
    element.tabIndex = 0;
    element.addEventListener('click', handler);
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handler();
      }
    });
  }

  function getIcon(title) {
    const lower = title.toLowerCase();
    if (lower.includes('farm') || lower.includes('sister')) return 'fa-seedling';
    if (lower.includes('burger') || lower.includes('food')) return 'fa-utensils';
    if (lower.includes('goodbye') || lower.includes('begin')) return 'fa-door-open';
    if (lower.includes('truthful') || lower.includes('honest')) return 'fa-shield-halved';
    if (lower.includes('patience') || lower.includes('sabr')) return 'fa-hourglass-half';
    if (lower.includes('caring') || lower.includes('heart') || lower.includes('love')) return 'fa-heart';
    if (lower.includes('truth') || lower.includes('trust')) return 'fa-scale-balanced';
    if (lower.includes('safe') || lower.includes('people') || lower.includes('protect')) return 'fa-user-shield';
    if (lower.includes('prayer') || lower.includes('salah') || lower.includes('dua')) return 'fa-hands-praying';
    if (lower.includes('quran') || lower.includes('read')) return 'fa-book-quran';
    if (lower.includes('mosque') || lower.includes('masjid')) return 'fa-mosque';
    if (lower.includes('family') || lower.includes('parent')) return 'fa-people-roof';
    if (lower.includes('friend') || lower.includes('kind')) return 'fa-hand-holding-heart';
    if (lower.includes('clean') || lower.includes('wudu')) return 'fa-droplet';
    if (lower.includes('share') || lower.includes('give') || lower.includes('charity')) return 'fa-hand-holding-dollar';
    if (lower.includes('respect') || lower.includes('elder')) return 'fa-handshake';
    if (lower.includes('whisper') || lower.includes('shadow')) return 'fa-moon';
    if (lower.includes('giant') || lower.includes('brave') || lower.includes('courage')) return 'fa-star';
    return 'fa-book-open-reader';
  }

  function getIconGradient(order) {
    const gradients = [
      'linear-gradient(135deg, #243d6b 0%, #cf296d 100%)',
      'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
      'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
      'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
      'linear-gradient(135deg, #f43f5e 0%, #fb923c 100%)',
      'linear-gradient(135deg, #14b8a6 0%, #22c55e 100%)',
      'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
      'linear-gradient(135deg, #ef4444 0%, #f97316 100%)'
    ];
    return gradients[(order - 1) % gradients.length];
  }

  function getAccentColor(order) {
    const colors = ['#cf296d','#6366f1','#ef4444','#10b981','#ec4899','#3b82f6','#f43f5e','#22c55e','#a855f7','#f97316'];
    return colors[(order - 1) % colors.length];
  }

  function renderBooks() {
    if (!root) return;

    currentBookContext = null;
    updateDashboardMetrics();
    errorS.classList.add('d-none');
    backToBooksBtn.classList.add('d-none');

    currentBookTitle.textContent = 'Choose a Book';
    currentBookSubtitle.textContent = 'Open a book to see its chapters.';
    root.classList.remove('chapter-mode');  // 4-col book grid
    root.innerHTML = '';

    const allChapters = getAllChaptersInOrder();
    const unlockedLimit = gameState.unlockedCount || 1;
    const fragment = document.createDocumentFragment();

    ALL_BOOKS.forEach((book) => {
      const bookChapters = allChapters.filter((chapter) => chapter.bId === book.id);
      const unlockedInBook = bookChapters.filter((chapter) => chapter.bookOrder === 1 || chapter.cId === 'chapter1' || chapter.globalOrder <= unlockedLimit).length;

      const card = document.createElement('div');
      card.className = 'library-item';

      // Books 5 to 7 have covers but no chapters yet. They used to show
      // "0 chapters · 0 open" and a View Chapters button that led to a
      // Coming Soon panel — a child clicked, waited, and was told no. The card
      // says so up front now, and does not pretend to be openable.
      if (!bookChapters.length) {
        card.classList.add('is-upcoming');
        card.setAttribute('aria-disabled', 'true');
        card.innerHTML =
          '<div class="library-cover"><img src="' + book.cover + '" alt="' + book.title + '" loading="lazy"></div>' +
          '<div class="library-body">' +
            '<div class="library-topline">' +
              '<span class="book-chip soon"><i class="fas fa-hourglass-half"></i> Coming soon</span>' +
            '</div>' +
            '<div class="library-title">' + book.title + '</div>' +
            '<div class="library-meta"><span class="lib-soon-note">Not ready yet</span></div>' +
          '</div>';
        fragment.appendChild(card);
        return;
      }

      makeInteractiveCard(card, () => showChapters(book.id, book.title));
      card.innerHTML =
        '<div class="library-cover"><img src="' + book.cover + '" alt="' + book.title + '" loading="lazy"></div>' +
        '<div class="library-body">' +
          '<div class="library-topline">' +
            '<span class="book-chip"><i class="fas fa-book"></i> ' + bookChapters.length + ' chapters</span>' +
            '<span class="book-chip muted"><i class="fas fa-lock"></i> ' + unlockedInBook + ' open</span>' +
          '</div>' +
          '<div class="library-title">' + book.title + '</div>' +
          '<div class="library-meta"><button class="lib-view-btn" type="button"><i class="fas fa-book-open"></i> View Chapters</button></div>' +
        '</div>';
      fragment.appendChild(card);
    });
    
    root.appendChild(fragment);
  }

  function showChapters(bookId, bookTitle) {
    currentBookContext = { bookId, bookTitle };
    updateDashboardMetrics();
    backToBooksBtn.classList.remove('d-none');

    currentBookTitle.textContent = bookTitle;
    currentBookSubtitle.textContent = 'Pick a chapter to start or review.';
    root.classList.add('chapter-mode');  // 1-col chapter list
    root.innerHTML = '';

    const chapters = getAllChaptersInOrder().filter((chapter) => chapter.bId === bookId);

    if (chapters.length === 0) {
      root.innerHTML =
        '<div class="empty-state">' +
          '<i class="fas fa-book-medical fa-2x" style="color:#cf296d;"></i>' +
          '<h4>Coming Soon</h4>' +
          '<p>Chapters for this book are still being uploaded.</p>' +
        '</div>';
      return;
    }

    const fragment = document.createDocumentFragment();

    chapters.forEach((item) => {
      const order = item.globalOrder;
      const stateId = item.stateId;
      // A paper learner's class works through whichever chapter the teacher
      // printed, so nothing is locked behind points they cannot earn online.
      const isUnlocked = isPaperLearner() || item.bookOrder === 1 || item.cId === 'chapter1' || order <= (gameState.unlockedCount || 1);
      const isCompleted = (gameState.completed || []).includes(stateId);
      const isParentApproved = (gameState.parent_approved || []).includes(stateId);
      const isTeacherApproved = (gameState.teacher_approved || []).includes(stateId);
      const chapterIcon = isUnlocked ? getIcon(item.title) : 'fa-lock';

      const card = document.createElement('div');
      card.className = 'library-item' + (!isUnlocked ? ' locked' : '');

      let subtitle = 'Open this chapter and continue the next step in your learning track.';
      let statusHtml = '';

      if (isUnlocked) {
        makeInteractiveCard(card, () => {
          window.location.href = 'activity.html?book=' + item.bId + '&chapter=' + item.cId;
        });

        if (isPaperLearner()) {
          if (isTeacherApproved) {
            statusHtml = '<span class="status-pill completed"><i class="fas fa-check-circle"></i> Approved · 50 ⭐</span>';
            subtitle = 'Your teacher recorded your activity sheet and approved it.';
          } else if (isCompleted) {
            statusHtml = '<span class="status-pill teacher"><i class="fas fa-clipboard-check"></i> Teacher has recorded it</span>';
            subtitle = 'Your teacher has your sheet. Approval comes next.';
          } else {
            statusHtml = '<span class="status-pill ready"><i class="fas fa-file-pen"></i> Do it on your sheet</span>';
            subtitle = 'Read the chapter here, then do the activity on your paper sheet.';
          }
        } else if (isTeacherApproved) {
          statusHtml = '<span class="status-pill completed"><i class="fas fa-check-circle"></i> ' + (currentStudent.role === 'individual' ? 'Completed' : 'Approved') + '</span>';
          subtitle = 'This chapter is fully approved and locked into your completed progress.';
        } else if (isParentApproved) {
          statusHtml = '<span class="status-pill teacher"><i class="fas fa-user-check"></i> Pending Teacher</span>';
          subtitle = 'Your family review is done. This chapter is now waiting for teacher approval.';
        } else if (isCompleted) {
          statusHtml = '<span class="status-pill pending"><i class="fas fa-spinner fa-spin"></i> Pending Review</span>';
          subtitle = 'You have submitted this task. It is still moving through the approval flow.';
        } else {
          statusHtml = '<span class="status-pill ready"><i class="fas fa-play-circle"></i> Start Chapter</span>';
        }
      } else if (order === (gameState.unlockedCount || 1) + 1) {
        statusHtml = '<button class="unlock-btn" type="button" onclick="event.stopPropagation(); unlockNext(' + order + ')"><i class="fas fa-unlock"></i><span>Unlock for 50 Points</span></button>';
        subtitle = 'Use 50 points to unlock this chapter and move your sequence forward.';
      } else {
        statusHtml = '<span class="status-pill locked"><i class="fas fa-lock"></i> Locked</span>';
        subtitle = 'Complete earlier chapters first to make this chapter available.';
      }

      const iconBg = isUnlocked ? getIconGradient(order) : 'linear-gradient(135deg, #cbd5e1, #94a3b8)';
      const accentColor = isUnlocked ? getAccentColor(order) : '#94a3b8';

      card.style.position = 'relative';
      card.innerHTML =
        '<div class="chapter-accent" style="background:' + accentColor + '"></div>' +
        '<div class="chapter-card-row">' +
          '<div class="chapter-icon' + (isUnlocked ? '' : ' locked') + '" style="background:' + iconBg + '"><i class="fas ' + chapterIcon + '"></i></div>' +
          '<div class="chapter-text">' +
            '<span class="ch-kicker">Chapter ' + item.bookOrder + '</span>' +
            '<div class="ch-title">' + item.title + '</div>' +
          '</div>' +
          '<div class="chapter-action">' + statusHtml + '</div>' +
        '</div>';
      fragment.appendChild(card);
    });
    
    root.appendChild(fragment);
  }

  async function fetchActivitiesData() {
    try {
      // Use the imported JSON directly; no templating needed.
      const data = ${raw(JSON.stringify(activitiesData))};
      apiData = data.default || data;
      renderBooks();
    } catch (err) {
      console.error('Failed to load activities data:', err);
      if (root) root.innerHTML = '';
      if (errorDetailsText) errorDetailsText.textContent = err && err.message ? err.message : 'Unknown loading error';
      if (errorS) errorS.classList.remove('d-none');
    }
  }

  async function uploadStudentProfile(file) {
    if (!currentStudent) return;

    if (!file.type || !file.type.startsWith('image/')) {
      alert('Please select an image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Please choose an image smaller than 5 MB.');
      return;
    }

    if (studentProfileUploadBtn) {
      studentProfileUploadBtn.disabled = true;
      studentProfileUploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Uploading...</span>';
    }
    if (studentProfileMeta) studentProfileMeta.textContent = 'Uploading your profile photo...';

    try {
      const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const scope = currentStudent.school_id ? 'schools/' + currentStudent.school_id : 'independent';
      const storageRef = ref(storage, scope + '/users/' + currentStudent.uid + '/profile-' + Date.now() + '.' + extension);

      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      await updateDoc(doc(db, 'users', currentStudent.uid), { photoURL: downloadURL });
      currentStudent.photoURL = downloadURL;
      if (studentProfilePreview) studentProfilePreview.src = downloadURL;
      const sidebarPhotoEl = document.getElementById('sidebarProfilePhoto');
      if (sidebarPhotoEl) sidebarPhotoEl.src = downloadURL;
      if (studentProfileMeta) studentProfileMeta.textContent = getLearnerTrackText() + ' - profile photo updated successfully.';

      try {
        const cachedUser = JSON.parse(sessionStorage.getItem('auth_user') || 'null');
        if (cachedUser && cachedUser.uid === currentStudent.uid) {
          cachedUser.photoURL = downloadURL;
          sessionStorage.setItem('auth_user', JSON.stringify(cachedUser));
        }
      } catch (sessionError) {
        console.error('Session cache update failed:', sessionError);
      }
    } catch (uploadError) {
      console.error('Profile upload error:', uploadError);
      if (studentProfileMeta) studentProfileMeta.textContent = 'Upload failed. Please try again.';
      alert('There was an issue uploading the profile photo.');
    }

    if (studentProfileUploadBtn) {
      studentProfileUploadBtn.disabled = false;
      studentProfileUploadBtn.innerHTML = '<i class="fas fa-camera"></i><span>Change Photo</span>';
    }
  }

  if (backToBooksBtn) {
    backToBooksBtn.addEventListener('click', () => renderBooks());
  }

  // File input is now directly inside avatar div as transparent overlay
  // Direct user touch triggers file picker without needing programmatic .click()
  if (studentProfileFileInput) {
    studentProfileFileInput.addEventListener('change', async (event) => {
      const input = event.target;
      if (input.files && input.files[0]) {
        await uploadStudentProfile(input.files[0]);
        const sidebarPhoto = document.getElementById('sidebarProfilePhoto');
        if (sidebarPhoto && currentStudent && currentStudent.photoURL) {
          sidebarPhoto.src = currentStudent.photoURL;
        }
        input.value = '';
      }
    });
  }

  window.unlockNext = async (num) => {
    if (!currentStudent) return;

    if ((gameState.points || 0) < 50) {
      alert('You need more points to unlock the next chapter.');
      return;
    }

    gameState.points -= 50;
    gameState.unlockedCount = num;

    try {
      await updateDoc(doc(db, 'users', currentStudent.uid), { game_state: gameState });
      updateDashboardMetrics();
      if (currentBookContext) {
        showChapters(currentBookContext.bookId, currentBookContext.bookTitle);
      } else {
        renderBooks();
      }
    } catch (err) {
      console.error(err);
      alert('There was an issue unlocking your chapter.');
    }
  };

  let hasInitializedDashboard = false;

  onAuthStateChanged(auth, async (user) => {
    // CRITICAL: never re-run on back-navigation. Firebase re-emits on every
    // WebView resume — we must ignore all calls after the first successful init.
    if (hasInitializedDashboard) return;

    if (!user) {
      // Don't show "login required" instantly — Firebase can briefly emit
      // null during token refresh, WebView resume, or back-navigation.
      // On Capacitor/Android wait up to 12s (WebView needs more time).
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
        if (restored) return; // a fresh onAuthStateChanged with the user will fire
      }
      showAccessOverlay('Authentication Required', 'You must be logged in as a Student to view this page with real data.');
      return;
    }

    try {
      const waitOverlay = document.getElementById('authWaitOverlay');
      if (waitOverlay) waitOverlay.remove();
      const demoOverlay = document.getElementById('demoOverlay');
      if (demoOverlay) demoOverlay.remove();
      
      const accountRef = doc(db, 'users', user.uid);
      const accountSnap = await getDoc(accountRef);

      if (!accountSnap.exists()) {
        showAccessOverlay('Student Profile Missing', 'We could not find your student record. Please log in again or contact support.');
        return;
      }

      accountProfile = accountSnap.data();
      familyIdentity = acResolveIdentity(user.uid, accountProfile);

      // Which /users doc holds the work. On a legacy student login it is the
      // account itself; on a family login it is whichever child was opened
      // from the family dashboard.
      let userDocRef = accountRef;
      let userData = accountProfile;

      if (familyIdentity.isFamilyAccount) {
        if (!familyIdentity.studentUid) {
          // Signed in as the family but no child chosen on this device yet.
          window.location.replace('/family');
          return;
        }

        userDocRef = doc(db, 'users', familyIdentity.studentUid);
        const childSnap = await getDoc(userDocRef);

        // Re-check ownership rather than trusting localStorage. The remembered
        // id survives a logout, so without this a second family signing in on
        // a shared device would land on the previous family's child — and the
        // Firestore rules would deny every read, which looks like a broken
        // page rather than the wrong profile.
        if (!childSnap.exists() || childSnap.data().family_uid !== user.uid) {
          acForget(user.uid);
          window.location.replace('/family');
          return;
        }

        userData = childSnap.data();
      } else if (userData.role !== 'student' && userData.role !== 'individual') {
        showAccessOverlay('Student Login Required', 'You cannot view this page with your current account. Please use a student or individual learner profile.');
        return;
      }

      currentStudent = { uid: userDocRef.id, ...userData };

      if (familyIdentity.isFamilyAccount) {
        const switchBtn = document.getElementById('familySwitchSidebarBtn');
        if (switchBtn) switchBtn.style.display = '';
      }

      applyParentAreaVisibility();

      // Read whenever there is a school, not only when the name is missing:
      // whether the School Wall link shows depends on it too.
      if (currentStudent.school_id) {
        try {
          const schoolSnap = await getDoc(doc(db, 'schools', currentStudent.school_id));
          if (schoolSnap.exists()) {
             const schoolData = schoolSnap.data();
             if (!currentStudent.school_name) currentStudent.school_name = schoolData.name || currentStudent.school_id;
             if (!currentStudent.school_logo_url && schoolData.logo_url) {
                 currentStudent.school_logo_url = schoolData.logo_url;
             }
             // Same test the teacher dashboard uses for its wall link.
             if (schoolData.type === 'weekly' && schoolData.wall_enabled === true) {
               ['schoolWallSidebarBtn', 'schoolWallMobileBtn'].forEach((id) => {
                 const el = document.getElementById(id);
                 if (el) el.style.display = '';
               });
             }
          }
        } catch (e) {
          console.error("Could not load school data", e);
        }
      }

      if (currentStudent.game_state) {
        gameState = currentStudent.game_state;
      } else {
        await updateDoc(userDocRef, { game_state: gameState });
      }

      if (!gameState.completed) gameState.completed = [];
      if (!gameState.parent_approved) gameState.parent_approved = [];
      if (!gameState.teacher_approved) gameState.teacher_approved = [];
      
      if (typeof gameState.unlockedCount !== 'number' || gameState.unlockedCount < 1) gameState.unlockedCount = 1;
      if (typeof gameState.points !== 'number') gameState.points = 0;

      // === Auto-migration: fix points from old totalPoints field or recalculate ===
      let needsSave = false;

      // If old 'totalPoints' field exists, merge it into 'points'
      if (typeof gameState.totalPoints === 'number' && gameState.totalPoints > 0 && gameState.points === 0) {
        gameState.points = gameState.totalPoints;
        delete gameState.totalPoints;
        needsSave = true;
      }

      // Safety net: recalculate points from teacher_approved if points are missing
      const expectedPoints = gameState.teacher_approved.length * 50;
      if (gameState.points < expectedPoints) {
        gameState.points = expectedPoints;
        needsSave = true;
      }

      // Ensure unlockedCount matches progress (1 base + teacher_approved chapters)
      const expectedUnlocked = 1 + gameState.teacher_approved.length;
      if (gameState.unlockedCount < expectedUnlocked) {
        gameState.unlockedCount = expectedUnlocked;
        needsSave = true;
      }

      if (needsSave) {
        console.log('[Student Dashboard] Auto-migrating game_state:', gameState);
        await updateDoc(userDocRef, { game_state: gameState });
      }

      currentStudent.game_state = gameState;
      loadChampionsBoard();
      hydrateStudentHeader();
      studentDashboardView.classList.remove('d-none');
      hasInitializedDashboard = true;
      await fetchActivitiesData();
      void showLearnerFeedback();
      window.switchStudentSection(currentStudentSection, false);
    } catch (err) {
      console.error('Firebase student dashboard error:', err);
      showAccessOverlay('Unable to Load Dashboard', 'There was a problem loading your dashboard. Please try again shortly.');
    }
  });

  window.logoutStudent = () => {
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

  // ── Refresh game_state silently when student returns from /activity ─────────
  // hasInitializedDashboard stays true so onAuthStateChanged won't re-run.
  // We manually re-fetch so chapters/points reflect the just-completed activity.
  async function refreshGameStateFromFirestore() {
    if (!currentStudent || !auth.currentUser) return;
    try {
      const freshSnap = await getDoc(doc(db, 'users', currentStudent.uid));
      if (!freshSnap.exists()) return;
      const freshData = freshSnap.data();
      if (!freshData.game_state) return;
      const newGs = freshData.game_state;
      const changed =
        (newGs.points || 0) !== (gameState.points || 0) ||
        (newGs.unlockedCount || 1) !== (gameState.unlockedCount || 1) ||
        JSON.stringify(newGs.completed || []) !== JSON.stringify(gameState.completed || []) ||
        JSON.stringify(newGs.teacher_approved || []) !== JSON.stringify(gameState.teacher_approved || []) ||
        JSON.stringify(newGs.parent_approved || []) !== JSON.stringify(gameState.parent_approved || []);
      if (!changed) return;
      gameState = newGs;
      currentStudent.game_state = gameState;
      updateDashboardMetrics();
      if (typeof hydrateStudentHeader === 'function') hydrateStudentHeader();
      if (currentBookContext) {
        showChapters(currentBookContext.bookId, currentBookContext.bookTitle);
      } else {
        if (typeof renderBooks === 'function') renderBooks();
      }
      console.log('[Dashboard] game_state refreshed after returning from activity.');
    } catch (e) {
      console.warn('[Dashboard] Silent refresh failed:', e);
    }
  }

  // pageshow fires when bfcache restores the page (Android back button)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshGameStateFromFirestore();
  });

  // visibilitychange fires when app resumes from background
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshGameStateFromFirestore();
  });

  // ── Back button handler (Capacitor) ──────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      const isCap = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
      if (isCap && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
        var lastBackPressStudent = 0;
        window.Capacitor.Plugins.App.removeAllListeners('backButton').then(() => {
          window.Capacitor.Plugins.App.addListener('backButton', () => {
            // If inside a book or sub-section — just navigate back
            if (currentBookContext) {
              currentBookContext = null;
              renderBooks();
              return;
            }
            if (currentStudentSection !== 'overview') {
              window.switchStudentSection('overview', false);
              return;
            }
            // On overview (main screen) — show warning toast first
            var now = new Date().getTime();
            if (now - lastBackPressStudent < 2000) {
              if (window.Capacitor.Plugins.App.minimizeApp) {
                window.Capacitor.Plugins.App.minimizeApp();
              } else {
                window.Capacitor.Plugins.App.exitApp();
              }
            } else {
              lastBackPressStudent = now;
              var toast = document.createElement('div');
              toast.innerText = 'Press back again to exit';
              toast.style.cssText = 'position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.85);color:white;padding:12px 24px;border-radius:30px;z-index:999999;font-family:sans-serif;font-size:14px;font-weight:500;text-align:center;box-shadow:0 4px 15px rgba(0,0,0,0.3);transition:opacity 0.2s ease;opacity:0;pointer-events:none;';
              document.body.appendChild(toast);
              setTimeout(function() { toast.style.opacity = '1'; }, 10);
              setTimeout(function() {
                toast.style.opacity = '0';
                setTimeout(function() { if(toast.parentNode) toast.remove(); }, 300);
              }, 2000);
            }
          });
        });
      }
    }, 1200);
  });

  // User's custom Book Accordion design
  (function(){
    if (window.__apkBookAccordionInit) return;
    window.__apkBookAccordionInit = true;
  
    function isBooksView(root){
      var items = root.querySelectorAll(':scope > .library-item');
      if (!items.length) return false;
      for (var i = 0; i < items.length; i++){
        var img = items[i].querySelector('.library-cover img');
        if (img && /\\/covers\\//.test(img.getAttribute('src') || '')) return true;
      }
      return false;
    }
  
    function shortLabel(text, idx){
      var t = (text || '').trim();
      var m = t.match(/Book\\s*\\d+/i);
      return m ? m[0] : 'Book ' + (idx + 1);
    }
  
    function transformBooks(root){
      var items = Array.prototype.slice.call(root.querySelectorAll(':scope > .library-item'));
      if (!items.length) return;
      root.dataset.apkAccordion = '1';
      root.classList.add('apk-book-accordion');
  
      var frag = document.createDocumentFragment();
      items.forEach(function(card, idx){
        var titleEl = card.querySelector('.library-title');
        var label = shortLabel(titleEl ? titleEl.textContent : '', idx);
  
        var wrap = document.createElement('div');
        wrap.className = 'apk-book-row';
  
        // A book with no chapters yet says so on the row itself, rather than
        // opening onto an empty panel.
        var upcoming = card.classList.contains('is-upcoming');

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'apk-book-btn' + (upcoming ? ' is-upcoming' : '');
        btn.setAttribute('aria-expanded', 'false');
        if (upcoming) btn.disabled = true;
        btn.innerHTML = '<span class="apk-book-num">' + (idx + 1) + '</span>'
          + '<span class="apk-book-label">' + label + '</span>'
          + (upcoming
              ? '<span class="apk-book-soon">Coming soon</span>'
              : '<i class="fas fa-chevron-down apk-book-caret"></i>');
  
        var panel = document.createElement('div');
        panel.className = 'apk-book-panel';
        panel.appendChild(card);
  
        btn.addEventListener('click', function(){
          var open = wrap.classList.toggle('open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
  
        wrap.appendChild(btn);
        wrap.appendChild(panel);
        frag.appendChild(wrap);
      });
  
      // Clear leftover children (none expected since all items moved) and append
      while (root.firstChild) root.removeChild(root.firstChild);
      root.appendChild(frag);
    }
  
    // Put the cards back the way showBooks() rendered them, so growing the
    // window back past 1024px does not leave the desktop grid full of
    // collapsed accordion rows.
    function unwrapBooks(root){
      var rows = Array.prototype.slice.call(root.querySelectorAll(':scope > .apk-book-row'));
      if (!rows.length) return;
      rows.forEach(function(row){
        var card = row.querySelector('.library-item');
        if (card) root.insertBefore(card, row);
        root.removeChild(row);
      });
    }

    function check(){
      var root = document.getElementById('activitiesRoot');
      if (!root) return;

      var isMobileOrCap = false;
      try {
        isMobileOrCap = (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || (window.innerWidth <= 1024);
      } catch(e) {}

      if (!isMobileOrCap) {
        root.dataset.apkAccordion = '';
        root.classList.remove('apk-book-accordion');
        unwrapBooks(root);
        return;
      }

      var hasAccordion = root.querySelector(':scope > .apk-book-row') !== null;
      if (hasAccordion) return;
      root.dataset.apkAccordion = '';
      root.classList.remove('apk-book-accordion');
      if (isBooksView(root)) transformBooks(root);
    }
  
    function init(){
      check();
      var root = document.getElementById('activitiesRoot');
      if (!root) return;
      var pending = false;
      var obs = new MutationObserver(function(){
        if (pending) return;
        pending = true;
        setTimeout(function(){ pending = false; check(); }, 0);
      });
      obs.observe(root, { childList: true });

      // check() only ever ran when the cards were re-rendered, so a viewport
      // that crossed the 1024px line without a re-render kept the wrong layout.
      var resizeTimer = null;
      window.addEventListener('resize', function(){
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(check, 150);
      });
    }
  
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  })();

</script>

<style>
  @media (max-width: 1024px) {

    /* Card itself: full row (override 50% rule above for chapter list view) */
    .student-page .apk-book-row.open .apk-book-panel .library-item,
    .student-page .catalog-grid > .library-item {
      flex: 1 1 100% !important;
      max-width: 100% !important;
      width: 100% !important;
      padding: 0 !important;
      min-height: 0 !important;
    }

    /* Book accordion buttons (APK-only) */
    .student-page .apk-book-accordion {
      display: flex !important;
      flex-direction: column !important;
      gap: 0.4rem !important;
    }
    .student-page .apk-book-row { display: block; }
    .student-page .apk-book-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.65rem 0.8rem;
      border-radius: 12px;
      border: 1px solid rgba(30,45,90,0.12);
      background: linear-gradient(180deg, #ffffff 0%, #f4f7ff 100%);
      color: #1E2D5A;
      font-weight: 800;
      font-family: 'Sora', sans-serif;
      font-size: 0.85rem;
      text-align: left;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(15,23,42,0.05);
      transition: all 0.18s ease;
    }
    .apk-book-btn:active { transform: translateY(1px); }
    .apk-book-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: linear-gradient(180deg, #d63678, #cf296d);
      color: #ffffff;
      font-size: 0.75rem;
      font-weight: 800;
      flex: 0 0 26px;
    }
    .apk-book-label { flex: 1 1 auto; }
    /* A book still being written: greyed, not tappable, and it says why. */
    .apk-book-btn.is-upcoming {
      background: #f8fafc;
      color: #6f7f96;
      box-shadow: none;
      cursor: default;
    }
    .apk-book-btn.is-upcoming .apk-book-num {
      background: #e2e8f0;
      color: #6f7f96;
    }
    .apk-book-soon {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #9a6510;
      background: #fdf3e3;
      padding: 3px 8px;
      border-radius: 999px;
      flex: 0 0 auto;
    }
    .apk-book-caret {
      color: #94a3b8;
      transition: transform 0.2s ease;
      font-size: 0.8rem;
    }
    .apk-book-row.open .apk-book-caret {
      transform: rotate(180deg);
      color: #ffffff;
    }
    .apk-book-row.open .apk-book-btn {
      background: linear-gradient(180deg, #1E2D5A 0%, #2a3d75 100%);
      color: #ffffff;
      border-color: transparent;
      box-shadow: 0 8px 18px rgba(30,45,90,0.25);
    }
    .apk-book-row.open .apk-book-num {
      background: rgba(255,255,255,0.18);
    }
    .apk-book-panel {
      display: none;
      padding: 0.5rem 0.25rem 0.1rem;
    }
    .apk-book-row.open .apk-book-panel { display: block; }
    .apk-book-row.open .apk-book-panel .library-item {
      flex: 1 1 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
    }
    /* Open accordion: show full natural book cover, no aspect cropping */
    .apk-book-row.open .apk-book-panel .library-cover {
      aspect-ratio: auto !important;
      height: auto !important;
      max-height: none !important;
      border-radius: 14px !important;
      overflow: hidden !important;
    }
    .apk-book-row.open .apk-book-panel .library-cover img {
      width: 100% !important;
      height: auto !important;
      max-height: none !important;
      object-fit: contain !important;
      display: block !important;
    }
  }
</style>
<!-- Warm Bento: the shared dashboard look. After this page's own <style> so it wins on order. -->
<link rel="stylesheet" href="/kidba_assets/css/dashboard-bento.css?v=1">

<link rel="stylesheet" href="kidba_assets/css/apk-bottombar.css">
<script defer src="kidba_assets/js/apk-bottombar.js"></script>
`
