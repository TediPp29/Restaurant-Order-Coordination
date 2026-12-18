import { useState } from 'react';
import StaffManagement from '../../features/admin/StaffManagement.jsx';
import TableManagement from '../../features/admin/TableManagement.jsx';
import MenuManagement from '../../features/admin/MenuManagement.jsx';
import '../../styles/tableOperations.css';
import '../../styles/adminEnhancements.css';

export default function AdminDashboard() {
  const [section, setSection] = useState('tables');

  return (
    <div>
      <header className="restora-panel-page-header">
        <h1>Административен панел</h1>
      </header>

      <div className="restora-panel-tabs" role="group" aria-label="Раздели на администрацията">
        <button type="button" className={section === 'tables' ? 'is-selected' : ''}
          aria-pressed={section === 'tables'} onClick={() => setSection('tables')}>
          Маси и поръчки
        </button>
        <button type="button" className={section === 'staff' ? 'is-selected' : ''}
          aria-pressed={section === 'staff'} onClick={() => setSection('staff')}>
          Персонал
        </button>
        <button type="button" className={section === 'tablets' ? 'is-selected' : ''}
          aria-pressed={section === 'tablets'} onClick={() => setSection('tablets')}>
          Клиентски таблети
        </button>
        <button type="button" className={section === 'menu' ? 'is-selected' : ''}
          aria-pressed={section === 'menu'} onClick={() => setSection('menu')}>
          Меню и артикули
        </button>
      </div>

      {section === 'staff' && <StaffManagement key="staff" />}
      {section === 'tablets' && <StaffManagement key="tablets" tablet />}
      {section === 'menu' && <MenuManagement />}
      {section === 'tables' && <TableManagement />}
    </div>
  );
}
