const HUB_URL = "http://localhost:5165/kycHub";

let connection = null;

export const startSignalRConnection = async (userEmail, onKycStatusUpdated, onKycSubmitted, onClaimStatusUpdated) => {
  if (connection) {
    try {
      await connection.stop();
    } catch (e) {
      console.warn("Error stopping old connection:", e);
    }
  }

  const signalR = window.signalR;
  if (!signalR) {
    console.error("SignalR library not loaded from CDN.");
    return null;
  }

  connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL, {
      skipNegotiation: true,
      transport: signalR.HttpTransportType.WebSockets
    })
    .withAutomaticReconnect()
    .build();

  connection.on("KycStatusUpdated", (data) => {
    console.log("[SignalR] KycStatusUpdated received:", data);
    if (onKycStatusUpdated) {
      onKycStatusUpdated(data);
    }
  });

  connection.on("KycSubmitted", (data) => {
    console.log("[SignalR] KycSubmitted received:", data);
    if (onKycSubmitted) {
      onKycSubmitted(data);
    }
  });

  connection.on("ClaimStatusUpdated", (data) => {
    console.log("[SignalR] ClaimStatusUpdated received:", data);
    if (onClaimStatusUpdated) {
      onClaimStatusUpdated(data);
    }
  });

  connection.on("UserDeactivated", (deactivatedUserId) => {
    console.log("[SignalR] UserDeactivated received:", deactivatedUserId);
    const loggedUser = JSON.parse(localStorage.getItem("user"));
    if (loggedUser && Number(loggedUser.userId) === Number(deactivatedUserId)) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user");
      alert("Your account has been deactivated. Please contact the administrator.");
      window.location.href = "/login";
    }
  });

  try {
    await connection.start();
    console.log("[SignalR] Connected successfully to /kycHub");

    if (userEmail) {
      const email = userEmail.trim().toLowerCase();
      if (email === "vijayasarathyvijayasarathy36@gmail.com" || email === "admin@insurance.com") {
        await connection.invoke("JoinAdminGroup");
        console.log("[SignalR] Joined Admin Group");
      } else {
        await connection.invoke("JoinCustomerGroup", email);
        console.log("[SignalR] Joined Customer Group for:", email);
      }
    }
  } catch (err) {
    console.error("[SignalR] Error connecting:", err);
  }

  return connection;
};

export const stopSignalRConnection = async () => {
  if (connection) {
    try {
      await connection.stop();
      console.log("[SignalR] Disconnected");
    } catch (err) {
      console.error("[SignalR] Error disconnecting:", err);
    }
    connection = null;
  }
};
