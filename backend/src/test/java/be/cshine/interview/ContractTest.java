package be.cshine.interview;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import org.yaml.snakeyaml.Yaml;

/** Fails when contracts/openapi.yaml and the code no longer describe the same API. */
@IntegrationTest
class ContractTest {

    private static final String PREFIX = "/api/v1";
    private static final Set<String> METHODS = Set.of("get", "post", "put", "patch", "delete");

    /** Built by Spring itself, so there is no class of ours to compare it with. */
    private static final Set<String> WITHOUT_CLASS = Set.of("Problem");

    @Autowired RequestMappingHandlerMapping requestMappingHandlerMapping;

    private Map<String, Map<String, Object>> paths;
    private Map<String, Map<String, Object>> schemas;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void readContract() throws IOException {
        Map<String, Object> contract = new Yaml().load(Files.readString(Path.of("../contracts/openapi.yaml")));
        paths = (Map<String, Map<String, Object>>) contract.get("paths");
        schemas = (Map<String, Map<String, Object>>) ((Map<String, Object>) contract.get("components")).get("schemas");
    }

    @Test
    void describesExactlyTheEndpointsThatExist() {
        Set<String> documented = new TreeSet<>();
        paths.forEach((path, operations) -> operations.keySet().stream()
                .filter(METHODS::contains)
                .forEach(method -> documented.add(method.toUpperCase() + " " + PREFIX + path)));

        Set<String> existing = new TreeSet<>();
        requestMappingHandlerMapping.getHandlerMethods().keySet().forEach(mapping -> mapping.getPatternValues().stream()
                .filter(path -> path.startsWith(PREFIX))
                .forEach(path -> mapping.getMethodsCondition()
                        .getMethods()
                        .forEach(method -> existing.add(method + " " + path))));

        assertThat(documented).isEqualTo(existing);
    }

    @Test
    void describesTheSameFieldsAndValuesAsTheCode() throws Exception {
        Map<String, Class<?>> classes = classesByName();

        for (var schema : schemas.entrySet()) {
            if (WITHOUT_CLASS.contains(schema.getKey())) {
                continue;
            }
            Class<?> type = classes.get(schema.getKey());
            assertThat(type).as("class for schema %s", schema.getKey()).isNotNull();
            assertThat(documentedNames(schema.getValue()))
                    .as("schema %s", schema.getKey())
                    .containsExactlyInAnyOrderElementsOf(actualNames(type));
        }
    }

    @SuppressWarnings("unchecked")
    private static Collection<String> documentedNames(Map<String, Object> schema) {
        return schema.containsKey("enum")
                ? (List<String>) schema.get("enum")
                : ((Map<String, Object>) schema.get("properties")).keySet();
    }

    private static List<String> actualNames(Class<?> type) {
        return type.isEnum()
                ? Arrays.stream(type.getEnumConstants()).map(Object::toString).toList()
                : Arrays.stream(type.getRecordComponents())
                        .map(component -> component.getName())
                        .toList();
    }

    /** Every record and enum of the app, including nested ones, by simple name. */
    private static Map<String, Class<?>> classesByName() throws Exception {
        var scanner = new ClassPathScanningCandidateComponentProvider(false) {
            @Override
            protected boolean isCandidateComponent(
                    org.springframework.beans.factory.annotation.AnnotatedBeanDefinition definition) {
                return true;
            }
        };
        scanner.addIncludeFilter((reader, factory) -> true);

        List<Class<?>> types = new ArrayList<>();
        for (var candidate : scanner.findCandidateComponents("be.cshine.interview")) {
            types.add(Class.forName(candidate.getBeanClassName()));
        }
        return types.stream()
                .filter(type -> type.isRecord() || type.isEnum())
                .collect(Collectors.toMap(Class::getSimpleName, type -> type, (a, b) -> a, HashMap::new));
    }
}
