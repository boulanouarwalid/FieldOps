package com.dev.field;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModuleBoundariesTest {
    @Test
    void modulesOnlyUseExposedDependencies() {
        ApplicationModules.of(FieldApplication.class).verify();
    }
}
