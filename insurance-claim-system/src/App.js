import React from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import Chatbot from "./components/Chatbot/Chatbot";
import "./assets/styles/global.css";
import "./assets/styles/theme.css";
import "./assets/styles/variables.css";
import "./assets/styles/animations.css";

import "./App.css";


function App() {

  return (

  

      <div className="App">

        <AppRoutes />
 <Chatbot />
      </div>

  );

}

export default App;