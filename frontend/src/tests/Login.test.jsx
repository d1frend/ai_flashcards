import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Login from '../pages/Login';

vi.mock('../api', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('Компонент Login (Авторизация)', () => {
  
  const renderLogin = () => {
    return render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );
  };

  it('Отрисовывает форму входа', () => {
    renderLogin();
    
    expect(screen.getByText('С возвращением!')).toBeInTheDocument();
    expect(screen.getByText('Войдите в свой аккаунт')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Пароль/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Войти/i })).toBeInTheDocument();
  });

  it('Позволяет вводить email и пароль', async () => {
    renderLogin();
    
    const emailInput = screen.getByLabelText(/Email/i);
    const passwordInput = screen.getByLabelText(/Пароль/i);
    
    await fireEvent.change(emailInput, { target: { value: 'student@test.com' } });
    await fireEvent.change(passwordInput, { target: { value: '12345' } });
    
    expect(emailInput.value).toBe('student@test.com');
    expect(passwordInput.value).toBe('12345');
  });
});