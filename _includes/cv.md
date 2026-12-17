{% include heading.html key="education" %}
======
{: #education}

{% for row in profile.education -%}
{% assign advisor_id = row[4] -%}
* {{ row[3] }}{% if page.lang == 'zh' %}，{{ row[1] }}{{ row[2] }}，{% else %}, {{ row[2] }}, {{ row[1] }}, {% endif %}<span class="period">{{ row[0] }}</span>{% if advisor_id %} · <span class="advisor">{% if page.lang == 'zh' %}导师{% else %}Advised by{% endif %} {% include advisor.html id=advisor_id %}</span>{% endif %}
{% endfor %}
{% include heading.html key="projects" %}
======
{: #projects}

{% for project in profile.projects -%}
* **{{ project.title }}**
  * {{ project.meta | escape }}
  * {{ project.description }}
{% endfor %}
{% include heading.html key="honors" %}
======
{: #honors}

{% for honor in profile.honors -%}
* {{ honor }}
{% endfor %}
