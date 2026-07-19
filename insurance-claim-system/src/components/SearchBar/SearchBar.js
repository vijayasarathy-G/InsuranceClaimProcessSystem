import React from "react";
import { FaSearch } from "react-icons/fa";
import "./SearchBar.css";

function SearchBar({
  placeholder,
  value,
  onChange,
  onSearch
}) {
  return (
    <div className="search-container">

      <div className="search-box">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />

        <FaSearch className="search-icon" />
      </div>

      <button
        className="search-btn"
        onClick={onSearch}
      >
        Search
      </button>

    </div>
  );
}

export default SearchBar;