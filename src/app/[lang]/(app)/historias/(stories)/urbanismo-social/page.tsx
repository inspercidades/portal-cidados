import { createStoryOverview } from "../../overview-route";

const route = createStoryOverview("urbanismo-social");

export const generateMetadata = route.generateMetadata;
export default route.Page;
