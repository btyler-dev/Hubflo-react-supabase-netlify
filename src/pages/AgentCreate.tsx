
import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";

const AgentCreate = () => {
  const location = useLocation();
  const templateData = location.state?.templateData;
  
  // If template data is available, we would redirect to agent form with the template data
  // But for now we'll just redirect to the agents list page
  
  return <Navigate to="/agents" replace />;
};

export default AgentCreate;
