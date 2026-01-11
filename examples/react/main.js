import "@hardanonymous/marquee-selector/style.css";
import MarqueeSelector from "@hardanonymous/marquee-selector";

const { useState, useEffect, useRef } = React;

function App() {
  const containerRef = useRef(null);
  const [items, setItems] = useState([]);
  const [selectedCount, setSelectedCount] = useState(0);

  useEffect(() => {
    // Create sample items
    const newItems = [];
    for (let i = 0; i < 20; i++) {
      newItems.push({
        id: i + 1,
        x: Math.random() * 500,
        y: Math.random() * 300,
        selected: false,
      });
    }
    setItems(newItems);

    // Initialize Marquee Selector
    if (containerRef.current) {
      const selector = new MarqueeSelector({
        container: containerRef.current,
      });

      selector.addTarget({
        selector: ".item",
        onSelectionStart: (target) => {
          console.log("Selection started on:", target);
        },
        onSelectionChange: (selectedElements) => {
          console.log("Selected elements:", selectedElements.length);
          setItems((prevItems) =>
            prevItems.map((item) => ({
              ...item,
              selected: selectedElements.some(
                (el) =>
                  el ===
                  containerRef.current.querySelector(
                    `[data-id="${item.id}"]`
                  )
              ),
            }))
          );
          setSelectedCount(selectedElements.length);
        },
        onSelectionEnd: (selectedElements) => {
          console.log(
            "Selection ended with",
            selectedElements.length,
            "elements"
          );
        },
        onClearClick: () => {
          console.log("Selection cleared");
          setItems((prevItems) =>
            prevItems.map((item) => ({ ...item, selected: false }))
          );
          setSelectedCount(0);
        }
      });
      // Enable the marquee selector
      selector.enable();
    }
  }, []);

  const resetSelection = () => {
    setItems((prevItems) =>
      prevItems.map((item) => ({ ...item, selected: false }))
    );
    setSelectedCount(0);
  };

  return React.createElement(
    "div",
    { className: "app" },
    React.createElement("h1", null, "Marquee Selector - React Example"),
    React.createElement("p", null, "Drag to select multiple items:"),
    React.createElement(
      "div",
      { ref: containerRef, className: "container" },
      items.map((item) =>
        React.createElement(
          "div",
          {
            key: item.id,
            "data-id": item.id,
            className: `item ${item.selected ? "selected" : ""}`,
            style: { left: item.x, top: item.y },
          },
          item.id
        )
      )
    ),
    React.createElement(
      "button",
      { onClick: resetSelection },
      "Reset Selection"
    ),
    React.createElement("p", null, `Selected: ${selectedCount}`)
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(App));
