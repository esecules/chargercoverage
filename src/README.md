# Data Pipeline
The data pipeline is periodically run on my desktop. It requires
much more compute power than serving the website. It computes the
heatmap data from changes to the charging station database.

It requires that graphhopper is installed and running as well as a 
postgres database.

# Stages
## Load Stations
Loads the latest charging station data to the database. Curently relies
on a CSV file obtained from the [AFDC](https://afdc.energy.gov/).

## Compute Distances
Computes the heatmap data from the charging station data. By assigning each
new charging station to the h3 index it lands inside, then computing the distances
to all adjacent h3 indices until 1000 km. It records the (source_h3, h3, distance)
tuple in the database.

For speed, it first uses the graphhopper SPT api to get a shortest path tree
from the charging station to all other charging stations within 1000 km.
Then from there we convert that to a list of h3 indices that the SPT covers.
From there, we expand the list of h3 indices to all the h3 indices immediately 
adjacent to the current ones minus the ones we have already processed. Once 
none of the h3 indices in the current round have a path to the source less than
1000 km, we stop expanding.

Ferries are treated specially. They are included as roads that have zero effective 
distance because a car is not using its own energy to travel.