import React from "react";
import "./DataTable.css";

function DataTable({ columns, data }) {
  return (
    <div className="table-container">

      <table className="data-table">

        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={index}>{column}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={rowIndex}>

              {row.map((cell, cellIndex) => {

                if (cell === "Approved") {
                  return (
                    <td key={cellIndex}>
                      <span className="status-approved">
                        {cell}
                      </span>
                    </td>
                  );
                }

                if (cell === "Pending") {
                  return (
                    <td key={cellIndex}>
                      <span className="status-pending">
                        {cell}
                      </span>
                    </td>
                  );
                }

                if (cell === "Rejected") {
                  return (
                    <td key={cellIndex}>
                      <span className="status-rejected">
                        {cell}
                      </span>
                    </td>
                  );
                }

                return <td key={cellIndex}>{cell}</td>;

              })}

            </tr>
          ))}
        </tbody>

      </table>

    </div>
  );
}

export default DataTable;