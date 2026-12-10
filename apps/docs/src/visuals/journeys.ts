import { defineJourneys } from "@docframes/journey/validate"
import { orderPaidJourney } from "./kafka/order-paid.journey"
import { supermartJourney } from "./spark/supermart.journey"

/** Every 3D journey of this site. Pages open them with <Journey id="..." />. */
export const journeys = defineJourneys([supermartJourney, orderPaidJourney])
