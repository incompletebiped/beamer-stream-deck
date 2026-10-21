import streamDeck from "@elgato/streamdeck";

import { ComeHome } from "./actions/come-home";
import { PauseCrossing } from "./actions/pause-crossing";

streamDeck.logger.setLevel("info");

streamDeck.actions.registerAction(new PauseCrossing());
streamDeck.actions.registerAction(new ComeHome());

streamDeck.connect();
