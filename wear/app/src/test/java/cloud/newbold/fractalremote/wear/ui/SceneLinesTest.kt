package cloud.newbold.fractalremote.wear.ui

import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Test

/* A scene's name breaks between words, never inside one. */
class SceneLinesTest {
    @Test
    fun twoWordsThatFitTakeTwoLines() {
        assertEquals(2, sceneLines("Lead Bright", 140.dp, fill = true))
    }

    @Test
    fun aWordWiderThanTheTileKeepsToOneLine() {
        // "Overdriven" on a 192 dp watch's half-width tile: broken, it read "Overdrive", "n".
        assertEquals(1, sceneLines("Overdriven Lead Tone", 66.dp, fill = true))
    }

    @Test
    fun oneWordIsOneLine() {
        assertEquals(1, sceneLines("Clean", 140.dp, fill = true))
    }

    @Test
    fun aScrollingRowIsOneLine() {
        assertEquals(1, sceneLines("Lead Bright", 140.dp, fill = false))
    }
}
