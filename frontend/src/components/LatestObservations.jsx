import { Landmark, Droplets, PawPrint, Navigation2 } from "lucide-react";

function LatestObservations({ issues = [], onSelectIssue }) {
  // Curated observations matching the design image, supplemented by live reports
  const defaultObservations = [
    {
      id: "obs-1",
      category: "Cultural Insights",
      title: "Community Gathering Spaces",
      description:
        "There's an underutilized area next to the library that could be turned into a community gathering space",
      icon: Landmark,
      theme: "peach"
    },
    {
      id: "obs-2",
      category: "Water Management",
      title: "Flooding Concerns",
      description:
        "After heavy rains, the area around Elm Street frequently floods. Improved drainage systems are needed",
      icon: Droplets,
      theme: "blue"
    },
    {
      id: "obs-3",
      category: "Environmental Observation",
      title: "Unusual Animal Sightings",
      description:
        "I've noticed a significant increase in squirrel population in the past few months. Could this indicate an imbalance...",
      icon: PawPrint,
      theme: "sand"
    },
    {
      id: "obs-4",
      category: "Urban Planning",
      title: "Traffic Flow Suggestions",
      description:
        "During rush hour, the intersection at Elm and 5th gets heavily congested. Adding a left-turn signal could help",
      icon: Navigation2,
      theme: "green"
    }
  ];

  // Combine with real issues if available
  const displayItems =
    issues.length > 0
      ? issues.slice(0, 4).map((issue, idx) => ({
          id: issue._id,
          category: issue.category || "Community Report",
          title: issue.title,
          description: issue.description,
          icon:
            idx % 4 === 0
              ? Landmark
              : idx % 4 === 1
              ? Droplets
              : idx % 4 === 2
              ? PawPrint
              : Navigation2,
          theme:
            idx % 4 === 0
              ? "peach"
              : idx % 4 === 1
              ? "blue"
              : idx % 4 === 2
              ? "sand"
              : "green",
          raw: issue
        }))
      : defaultObservations;

  return (
    <div className="observations-column">
      <div className="column-header">
        <h3>Latest Observations</h3>
      </div>

      <div className="observations-stack">
        {displayItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="observation-card"
              onClick={() => onSelectIssue && item.raw && onSelectIssue(item.raw)}
            >
              <div className={`observation-icon-circle icon-theme-${item.theme}`}>
                <Icon size={16} />
              </div>

              <div className="observation-body">
                <span className="observation-category">{item.category}</span>
                <h4>{item.title}</h4>
                <p className="observation-snippet">“{item.description}”</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LatestObservations;

