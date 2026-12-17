"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  getCategorizedTools,
  type ToolCategoryId,
} from "@/tools/commandPalette";
import { ArrowRightIcon, ToolIcon } from "./Icons";

type FilterValue = "all" | ToolCategoryId;

export function HomeDirectory() {
  const [selectedCategory, setSelectedCategory] = useState<FilterValue>("all");

  const categories = useMemo(() => getCategorizedTools(), []);

  const visibleCategories = useMemo(
    () =>
      selectedCategory === "all"
        ? categories
        : categories.filter((group) => group.id === selectedCategory),
    [categories, selectedCategory],
  );

  return (
    <section className="directory-section" aria-label="Developer tools">
      <div className="container">
        <div
          className="directory-filter-bar"
          role="tablist"
          aria-label="Filter tools by section"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "all"}
            className="directory-filter-tab"
            data-active={selectedCategory === "all" ? "true" : "false"}
            onClick={() => setSelectedCategory("all")}
          >
            All
          </button>
          {categories.map((group) => (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === group.id}
              className="directory-filter-tab"
              data-active={selectedCategory === group.id ? "true" : "false"}
              onClick={() => setSelectedCategory(group.id)}
            >
              {group.label}
            </button>
          ))}
        </div>

        <div className="directory-sections-stack">
          {visibleCategories.map((group) => (
            <div
              key={group.id}
              id={group.id}
              className="directory-category-block"
            >
              <div className="section-header">
                <h2 className="section-title">{group.label}</h2>
              </div>

              <div className="tools-grid">
                {group.tools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/${tool.slug}/`}
                    className="tool-card"
                  >
                    <div className="tool-card-top">
                      <span className="tool-card-icon">
                        <ToolIcon slug={tool.slug} width={18} height={18} />
                      </span>
                      <span className="tool-card-arrow" aria-hidden="true">
                        <ArrowRightIcon width={14} height={14} />
                      </span>
                    </div>

                    <div className="tool-card-body">
                      <h3 className="tool-card-title">{tool.name}</h3>
                      <p className="tool-card-tagline">{tool.tagline}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
