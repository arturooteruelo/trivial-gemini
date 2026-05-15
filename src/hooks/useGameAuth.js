import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export function useGameAuth() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [globalOptions, setGlobalOptions] = useState({
    failOnTimeout: false,
    devMode: false,
    questionTimeout: 60,
    wrongAnswerPenalty: 0
  });

  const fetchGlobalOptions = async () => {
    const { data: oRow } = await supabase.from('options').select('*').eq('id', 1).single();
    if (oRow && oRow.options_data) {
      const oData = oRow.options_data;
      const options = {
        failOnTimeout: oData.fail_on_timeout,
        devMode: oData.dev_mode,
        questionTimeout: oData.question_timeout || 60,
        wrongAnswerPenalty: oData.wrong_answer_penalty || 0
      };
      setGlobalOptions(options);
      return options;
    }
    return null;
  };

  const checkAdmin = async (currentSession) => {
    if (!currentSession) {
      setIsAdmin(false);
      setAuthChecking(false);
      return;
    }
    const { data } = await supabase.from('admins').select('*').eq('email', currentSession.user.email).single();
    setIsAdmin(!!data);
    setAuthChecking(false);
    
    if (data) {
      await fetchGlobalOptions();
    }
  };

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) checkAdmin(currentSession);
      else setAuthChecking(false);
    });

    // Auth listener
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      checkAdmin(currentSession);
    });

    return () => {
      authSub.unsubscribe();
    };
  }, []);

  return {
    session,
    isAdmin,
    authChecking,
    globalOptions,
    setGlobalOptions,
    fetchGlobalOptions
  };
}
