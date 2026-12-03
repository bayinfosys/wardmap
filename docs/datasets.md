# Candidate open datasets

Research notes, not a plan: UK open datasets that could be shown at
ward level or above, gathered in an earlier discussion about an annual
"census-lite". The backlog item "Open datasets" picks from this list.
This file is outside site/ and is not published.

## For wardmap

Three questions decide whether a dataset fits:

- **Wales.** Several sources below cover England only (English Housing
  Survey, MHCLG dwelling stock, NNDR3, the English Private Landlord
  Survey, the Private Rented Sector Database). Each needs a Welsh
  equivalent, to be confirmed: StatsWales for housing and
  non-domestic rates, the Welsh Housing Conditions Survey, and Rent
  Smart Wales for landlord registration.
- **Geography.** The site works in electoral wards. Much of the data
  stops at output area, LSOA, MSOA, local authority or region, which
  needs boundary layers of its own (backlog: "Statistical
  geographies") or an honest best-fit to wards.
- **Licence and personal data.** OGL data can be republished with
  attribution. Licensed data limits what can be published, usually to
  aggregates. Keeping individuals out avoids most problems.

## Mostly open (OGL): reuse and republish with attribution

- Census 2021 (Nomis): tenure and HMO tables, down to output area or
  local authority
- English Housing Survey, MHCLG dwelling stock by tenure, Local
  Authority Housing Statistics (HMO counts): local authority level
- ONS small area income estimates: MSOA level; model-based, not for
  trends over time
- PAYE RTI: monthly employment and pay by local authority
- ASHE and BRES (Nomis)
- HMRC Survey of Personal Incomes Table 3.14: income and tax by local
  authority
- HMRC income tax liabilities: by region and tax band
- HMRC property rental income statistics: unincorporated landlords only
- HMRC Stamp Duty Land Tax statistics: by local authority
- VOA council tax stock by band: LSOA level
- DWP Stat-Xplore: Universal Credit housing entitlement by tenure
- NNDR3 business rates collected and reliefs granted: by council,
  England only
- English Private Landlord Survey: published tables
- OS Open UPRN, Land Registry Price Paid

## Usable, but check the terms before republishing

- VOA business rates list: every non-domestic property, with use and
  rateable value; the best source for land use
- EPC register: property-level tenure; the address data carries
  licensing conditions
- Companies House: company data, accounts (iXBRL) and PSC ownership
  chains; free, but PSC data names individuals, which is personal data

## Restricted

- CCOD/OCOD (Land Registry company and overseas ownership): free under
  licence with registration; the addresses carry OS and Royal Mail
  rights; publish aggregates, not records
- SPI Public Use Tape: record-level microdata under a UK Data Service
  licence; no redistribution
- Find Case Law: bulk computational analysis needs a separate free
  licence, which requires a public statement

## Coming

- Private Rented Sector Database (England): landlord register due to go
  live from 15 December 2026, with no public access at launch

## From the same discussion

- Two strands: a "census of the land" (corporate ownership and land
  use) and income sources by region; individual ownership and court
  data were dropped, partly over personal data
- Most of the "difficult facts" (rentals, HMOs, portfolio landlords,
  benefit-funded rents) are published, but fragmented across
  departments and levels of detail
- An architecture sketched for the wider project: a bronze, silver and
  gold lakehouse in Parquet and DuckDB; shared reference tables for
  geography, UPRN, company number and period; one long table of
  published aggregates plus record-level tables per source; a metadata
  layer for licences and caveats, with tax rules held as data
