import React, { useEffect, useState } from 'react';
import { Employee, DEFAULT_EMPLOYEES } from '../types';

interface UserManagerProps {
  onBack: () => void;
}

const MASTER_PASSWORD = 'penalidades';

const UserManager: React.FC<UserManagerProps> = ({ onBack }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newPosition, setNewPosition] = useState('');

    useEffect(() => {
    chrome.storage.local.get(['employees'], (result) => {
        let storedEmployees: Employee[] = Array.isArray(result.employees) ? result.employees : [];
        const combined = [...DEFAULT_EMPLOYEES];
        storedEmployees.forEach(emp => {
        if (!combined.some(e => e.id === emp.id)) {
            combined.push(emp);
        }
        });
        setEmployees(combined);
        chrome.storage.local.set({ employees: combined });
    });
    }, []);

  const saveEmployees = (updated: Employee[]) => {
    setEmployees(updated);
    chrome.storage.local.set({ employees: updated });
  };

  const handleLogin = () => {
    if (password === MASTER_PASSWORD) {
      setAuthenticated(true);
    } else {
      alert('Senha incorreta');
    }
  };

  const handleAdd = () => {
    if (!newName || !newPosition) return;
    const newEmployee: Employee = {
      id: Date.now().toString(),
      name: newName,
      position: newPosition,
    };
    saveEmployees([...employees, newEmployee]);
    setNewName('');
    setNewPosition('');
  };

  const handleDelete = (id: string) => {
    const updated = employees.filter((e) => e.id !== id);
    saveEmployees(updated);
  };

    if (!authenticated) {
    return (
        <div className="user-manager">
        <h2>Gerenciar Usuários</h2>

        <div className="login-section">
            <input
            className="login-input"
            type="password"
            placeholder="Digite a senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            />
            <button className="login-button" onClick={handleLogin}>
            Entrar
            </button>
            <button className="back_button" onClick={onBack}>
            Voltar
            </button>
        </div>
        </div>
    );
    }

  return (
    <div className="user-manager">
      <h2>Usuários</h2>

      <div className="user-list">
        {employees.map((emp) => (
          <div key={emp.id} className="user-item">
            <div className="user-info">
              <h4>{emp.name}</h4>
              <span>{emp.position}</span>
            </div>
            <div className="user-actions">
              <button className="delete-btn" onClick={() => handleDelete(emp.id)}>
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="add-user-section">
        <h3>Adicionar Novo Usuário</h3>
        <form
          className="add-user-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleAdd();
          }}
        >
          <input
            type="text"
            placeholder="Nome"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Cargo"
            value={newPosition}
            onChange={(e) => setNewPosition(e.target.value)}
          />
          <button type="submit">Adicionar</button>
        </form>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="back_button" onClick={onBack}>
          Voltar
        </button>
      </div>
    </div>
  );
};

export default UserManager;
