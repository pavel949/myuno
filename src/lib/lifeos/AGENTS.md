# src/lib/lifeos rules
- Public Life OS lists read `usePublicLifeSituations`: database records minus role-mirror codes and entries with no scenarios and no services, because a role is an audience filter and an empty entry is a dead end. Titles and order stay in `life_situations`; never override them in code, and never treat unknown content as empty.
