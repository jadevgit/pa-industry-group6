import { useNavigate } from "react-router-dom";
import callIcon from "../assets/call-icon.webp";
import chatIcon from "../assets/chat-icon.webp";

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-tiles">
      {/* CALL button */}
      <button className="home-tile" onClick={() => navigate("/call")}>
        <img className="home-tile-img" src={callIcon} alt="" />
        <span className="home-tile-label">Call</span>
      </button>

      {/* CHAT button */}
      <button className="home-tile" onClick={() => navigate("/chat")}>
        <img className="home-tile-img" src={chatIcon} alt="" />
        <span className="home-tile-label">Chat</span>
      </button>
    </div>
  );
};

export default Home;
