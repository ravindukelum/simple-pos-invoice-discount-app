import React, { useState } from 'react';
import Login from './Login';
import Signup from './Signup';

type AuthMode = 'login' | 'signup';

type AuthScreenProps = {
  onAuthenticated: () => void;
};

const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');

  const handleSwitchToSignup = () => {
    setMode('signup');
  };

  const handleSwitchToLogin = () => {
    setMode('login');
  };

  const handleAuthenticated = () => {
    onAuthenticated();
  };

  if (mode === 'signup') {
    return (
      <Signup
        onSignup={handleAuthenticated}
        onSwitchToLogin={handleSwitchToLogin}
      />
    );
  }

  return (
    <Login
      onLogin={handleAuthenticated}
      onSwitchToSignup={handleSwitchToSignup}
    />
  );
};

export default AuthScreen;