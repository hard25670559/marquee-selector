import "@hardanonymous/marquee-selector/style.css";
import MarqueeSelector from "@hardanonymous/marquee-selector";

const { createApp } = Vue;

createApp({
  data() {
    return {
      items: [],
      selectedCount: 0,
    };
  },
  mounted() {
    // Create sample items
    for (let i = 0; i < 20; i++) {
      this.items.push({
        id: i + 1,
        x: Math.random() * 500,
        y: Math.random() * 300,
        selected: false,
      });
    }

    // Initialize Marquee Selector
    this.selector = new MarqueeSelector({
      container: this.$refs.container,
    });

    this.selector.addTarget({
      selector: ".item",
      onSelectionStart: (target) => {
        console.log("Selection started on:", target);
      },
      onSelectionChange: (selectedElements) => {
        console.log("Selected elements:", selectedElements.length);
        // Update selection state
        this.items.forEach((item) => {
          const itemEl = this.$refs.container.querySelector(
            `[data-id="${item.id}"]`
          );
          item.selected = selectedElements.includes(itemEl);
        });
        this.selectedCount = selectedElements.length;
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
        this.items.forEach((item) => {
          item.selected = false;
        });
        this.selectedCount = 0;
      },
    });

    // Enable the marquee selector
    this.selector.enable();
  },
  methods: {
    resetSelection() {
      this.items.forEach((item) => {
        item.selected = false;
      });
      this.selectedCount = 0;
    },
  },
}).mount("#app");
